import logging
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException
from pydantic import ValidationError

from app.models.generation import Generation
from app.models.brand import Brand
from app.database import SessionLocal
from app.config import settings
from app.services import media, providers
from app.services import runpod_service, storage_service

log = logging.getLogger(__name__)
ACTIVE = ("PENDING", "SUBMITTED", "PROCESSING")
MAX_RETRIES = 3


def require_configuration(kind, model_name=None):
    provider = providers.provider_for(model_name)
    if provider == "cloudflare":
        if not settings.cloudflare_configured:
            raise HTTPException(503, settings.cloudflare_error)
        return
    if provider == "magic_hour":
        if not settings.magic_hour_configured:
            raise HTTPException(503, "Set a separate Magic Hour API key in backend/.env and restart the backend.")
        return
    try:
        config = runpod_service.RunPodSettings()
        endpoint = config.runpod_image_endpoint_id if kind == "image" else config.runpod_video_endpoint_id
        if not config.runpod_api_key or not endpoint:
            raise HTTPException(503, "RunPod is not configured for this generation type.")
        storage_service.StorageSettings()
    except ValidationError:
        raise HTTPException(503, "Generation storage or GPU configuration is incomplete.") from None


def to_out(g: Generation) -> dict:
    data = {c.name: getattr(g, c.name) for c in g.__table__.columns}
    data["type"] = g.type
    data["settings"] = g.settings or {}
    try:
        data["output_urls"] = []
        if g.status == "COMPLETED":
            if g.provider != "runpod":
                data["output_urls"] = [f"/api/generations/{g.id}/media/{i}" for i,_ in enumerate(g.output_keys or [])]
            else:
                data["output_urls"] = [storage_service.signed_url(k) for k in (g.output_keys or [])]
    except Exception:
        data["output_urls"] = []
        data["error_message"] = "Legacy output storage unavailable."
    return data


def _fail(g, message):
    g.status, g.error_message = "FAILED", message


def _submit(db, g):
    ext, count = ("png", g.settings.get("num_outputs", 1)) if g.type == "image" else ("mp4", 1)
    g.output_keys = [f"users/{g.user_id}/outputs/{uuid.uuid4().hex}.{ext}" for _ in range(count)]
    g.status, g.error_message, g.job_id = "PENDING", None, None
    db.commit()
    try:
        payload = {
            **g.settings, "model_name": g.model_name, "prompt": g.prompt, "negative_prompt": g.negative_prompt,
            "upload_urls": [storage_service.signed_url(k, "put_object", 7200) for k in g.output_keys],
        }
        if g.input_key:
            payload["image_url"] = storage_service.signed_url(g.input_key, expires=7200)
        g.job_id = runpod_service.submit(g.type, payload)
        g.status = "SUBMITTED"
    except Exception as exc:
        log.warning("Submission failed for generation %s (%s)", g.id, type(exc).__name__)
        _fail(g, "Could not start the job. Try again.")
    db.commit()
    return g


def create(db, user_id, kind, request, image=None, background=None):
    """image is (bytes, content_type, extension), already validated."""
    values = request.model_dump(exclude_none=True)
    values.setdefault("negative_prompt", None)
    top = {k: values.pop(k) for k in ("brand_id", "model_name", "prompt", "negative_prompt")}
    provider = providers.provider_for(top["model_name"])
    g = Generation(user_id=user_id, type=kind, provider=provider, settings=values, output_keys=[], **top)
    if provider != "runpod":
        if kind == "image" and values.get("num_outputs", 1) != 1:
            raise HTTPException(422,"Cloudflare currently generates one image per request.")
        if image:
            try:
                g.input_key = media.save(user_id,image[0],image[2])
            except OSError:
                raise HTTPException(503, "Source image storage unavailable.") from None
        g.status = "PENDING"
        db.add(g)
        db.commit()
        db.refresh(g)
        background.add_task(process_new, g.id)
        return g
    if image:
        data, content_type, ext = image
        g.input_key = f"users/{user_id}/inputs/{uuid.uuid4().hex}.{ext}"
        try:
            storage_service.upload(g.input_key, data, content_type)
        except Exception:
            raise HTTPException(503, "Source image storage is unavailable.") from None
    db.add(g)
    return _submit(db, g)


def retry(db, g, background=None):
    if providers.provider_for(g.model_name) != g.provider:
        raise HTTPException(409, "Saved provider does not match the original model. Retry blocked.")
    g.retry_count += 1
    if g.provider != "runpod":
        g.status="PENDING";g.error_message=None;g.completed_at=None;g.job_id=None
        db.commit();background.add_task(process_new,g.id)
        return g
    g.completed_at = None
    return _submit(db, g)


def refresh(db, g):
    if g.provider != "runpod": return refresh_new(db,g)
    if g.status not in ACTIVE or not g.job_id:
        return g
    try:
        job = runpod_service.status(g.type, g.job_id)
    except runpod_service.RunPodError:
        return g  # temporary: try again on the next poll
    remote = job.get("status")
    if remote == "IN_PROGRESS":
        g.status = "PROCESSING"
    elif remote == "COMPLETED":
        output = job.get("output")
        if isinstance(output, dict) and output.get("error"):
            _fail(g, "The GPU worker reported an error.")
        elif _outputs_exist(g):
            g.status, g.completed_at = "COMPLETED", datetime.now(timezone.utc)
        else:
            _fail(g, "The job finished but no output file was received.")
    elif remote in ("FAILED", "TIMED_OUT", "CANCELLED"):
        _fail(g, "The GPU job failed or timed out.")
    db.commit()
    return g


def _outputs_exist(g):
    try:
        return bool(g.output_keys) and all(storage_service.exists(k) for k in g.output_keys)
    except Exception:
        raise HTTPException(503, "Generation output storage is unavailable.") from None


def delete(db, g):
    if g.provider != "runpod":
        keys=[*(g.output_keys or []),g.input_key]
        db.delete(g);db.commit()
        for key in keys: media.remove(key)
        return
    try:
        for key in [*(g.output_keys or []), *([g.input_key] if g.input_key else [])]:
            storage_service.delete(key)
    except Exception:
        raise HTTPException(503, "Generation output storage is unavailable.") from None
    db.delete(g)
    db.commit()

def brand_prompt(db,g):
    b=db.query(Brand).filter_by(id=g.brand_id,user_id=g.user_id).first()
    if not b: return g.prompt
    context=f"Brand: {b.name}; industry: {b.industry}; category: {b.category}; description: {b.description}; audience: {b.audience}; personality: {b.personality}; visual style: {b.style}; colors: {', '.join(b.colors or [])}; voice: {b.tone}; positioning: {b.positioning}; typography: {b.typography}; guidelines: {b.guidelines}"
    if g.settings.get("style"): context+=f"; image style: {g.settings['style']}"
    if g.negative_prompt: context+=f"; avoid: {g.negative_prompt}"
    return (g.prompt+"\n"+context)[:10000 if g.provider == "magic_hour" else 3600]

def process_new(generation_id):
    with SessionLocal() as db:
        g=db.query(Generation).filter_by(id=generation_id).with_for_update().first()
        if not g or g.status!="PENDING": return
        g.status="PROCESSING";db.commit()
        try:
            prompt=brand_prompt(db,g)
            source=media.path(g.input_key).read_bytes() if g.input_key else None
            if g.provider == "cloudflare" and g.model_name == providers.FLUX and g.type == "image":
                data,ext=providers.cloudflare_image(prompt,g.settings,source)
                g.output_keys=[media.save(g.user_id,data,ext)]
                g.status="COMPLETED";g.completed_at=datetime.now(timezone.utc)
            elif g.provider == "magic_hour" and g.model_name in providers.VIDEO_MODELS and g.type == "video":
                result=providers.magic_submit(prompt,g.settings,g.model_name,f"brandforge-{g.id}-{g.retry_count}-{uuid.uuid4().hex}",source)
                g.job_id=str(result["id"]);g.credits_charged=result.get("credits_charged");g.status="SUBMITTED"
            else:
                raise providers.ProviderRejected("Unsupported generation provider or model.")
        except OSError:
            g.status = "UNKNOWN"
            g.error_message = "Media storage unavailable. Check provider usage before resubmitting."
        except providers.ProviderRejected as exc:
            _fail(g,str(exc))
        except providers.ProviderUnknown as exc:
            g.status="UNKNOWN";g.error_message=str(exc)
        except Exception as exc:
            log.warning("Provider submission uncertain for generation %s (%s)",g.id,type(exc).__name__)
            g.status="UNKNOWN";g.error_message="Submission outcome unknown. Check provider history or usage before creating a replacement."
        if g.error_message:
            log.warning("generation_id=%s provider=%s status=%s reason=%s", g.id, g.provider, g.status, g.error_message)
        db.commit()

def refresh_new(db,g):
    if g.status not in ACTIVE: return g
    if not g.job_id:
        # A process interruption must never silently submit a second billable request.
        updated=g.updated_at
        if updated and (datetime.now(timezone.utc)-updated.replace(tzinfo=updated.tzinfo or timezone.utc)).total_seconds()>600:
            g.status="UNKNOWN";g.error_message="Local job interrupted or timed out. Check provider history.";db.commit()
        return g
    if g.provider!="magic_hour": return g
    try:
        result=providers.magic_status(g.job_id)
        status=str(result.get("status","")).lower()
        if status=="draft":
            g.status="UNKNOWN";g.error_message="Magic Hour project is still a draft. Check project history before submitting again."
        elif status=="queued": g.status="SUBMITTED"
        elif status in ("rendering","processing"): g.status="PROCESSING"
        elif status=="complete":
            downloads=result.get("downloads") or []
            if not downloads: raise providers.ProviderRejected("Missing video download.")
            data=providers.download_video(downloads[0]["url"])
            g.output_keys=[media.save(g.user_id,data,"mp4")]
            g.status="COMPLETED";g.completed_at=datetime.now(timezone.utc);g.error_message=None
        elif status in ("error","failed"): _fail(g,"Magic Hour generation failed. Review provider account for details.")
        elif status in ("canceled","cancelled"): g.status="CANCELLED"
        else: return g
        db.commit()
    except providers.ProviderRejected:
        g.status="UNKNOWN";g.error_message="Provider output unavailable. Check the original project; do not submit again automatically.";db.commit()
    except Exception as exc:
        log.warning("Provider status unavailable for generation %s (%s)",g.id,type(exc).__name__)
    return g
