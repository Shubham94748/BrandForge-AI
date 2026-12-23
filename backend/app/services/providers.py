"""Documented provider integrations, no automatic billable retries."""
import base64
from urllib.parse import urlsplit
import httpx
from app.config import settings
from app.services import media

FLUX = "flux-2-klein-9b"
VIDEO_MODELS = {"ltx-2.5", "wan-2.2"}
CF_MODEL = "@cf/black-forest-labs/" + FLUX
CF_API = "https://api.cloudflare.com/client/v4"
CF_URL = CF_API + "/accounts/{}/ai/run/" + CF_MODEL
MH_URL = "https://api.magichour.ai/v1"

class ProviderRejected(Exception): pass
class ProviderUnknown(Exception): pass

def provider_for(model):
    return "cloudflare" if model == FLUX else "magic_hour" if model in VIDEO_MODELS else "runpod"

def dimensions(ratio, resolution):
    size = int(resolution)
    w,h=map(int,ratio.split(":"))
    return (size, round(size*h/w/16)*16) if w>=h else (round(size*w/h/16)*16,size)

def response_json(r):
    if r.status_code in (408, 409, 429) or r.status_code >= 500:
        raise ProviderUnknown("Provider outcome uncertain. Check project history before resubmitting.")
    if r.status_code == 401:
        raise ProviderRejected("Magic Hour authentication failed. Check the separate Magic Hour key.")
    if r.status_code == 402:
        raise ProviderRejected("Insufficient generation credits. Check your provider balance.")
    if r.status_code == 403:
        raise ProviderRejected("Provider access denied. Check account permissions and plan.")
    if r.status_code == 404:
        raise ProviderRejected("Magic Hour could not find the requested endpoint or project.")
    if r.status_code in (400, 422):
        raise ProviderRejected("Provider rejected the generation settings. Check the model, prompt and source image.")
    if r.status_code >= 400:
        raise ProviderRejected(f"Provider rejected request (HTTP {r.status_code}). Check key, plan and credits.")
    try: return r.json()
    except ValueError: raise ProviderUnknown("Unexpected provider response") from None

def cloudflare_response(r):
    try:
        payload = r.json()
    except ValueError:
        payload = None
    errors = payload.get("errors") if isinstance(payload, dict) else None
    if r.is_success and isinstance(payload, dict) and payload.get("success") is not False and not errors:
        return payload
    first = errors[0] if isinstance(errors, list) and errors else {}
    first = first if isinstance(first, dict) else {}
    code = str(first.get("code"))
    message = str(first.get("message", "")).lower()
    status = r.status_code
    if status in (408, 504):
        raise ProviderUnknown("Cloudflare timed out. Check usage before resubmitting.")
    if status >= 500 or status == 409 or (r.is_success and not isinstance(payload, dict)):
        raise ProviderUnknown("Cloudflare response unavailable. Check usage before resubmitting.")
    if status == 429:
        reason = "Rate limit reached. Wait before retrying."
    elif status == 401 or code in {"6003", "9109"}:
        reason = "Authentication failed. Check the Workers AI token."
    elif status == 403:
        reason = "Access denied. Verify token validity, account scope and Workers AI permissions."
    elif status == 402:
        reason = "Check the account billing plan and available credits."
    elif "model" in message and status in (400, 404, 422):
        reason = "FLUX model unavailable. Verify the model in the account catalog."
    elif "account" in message:
        reason = "Verify the Cloudflare account ID and token scope."
    elif status in (404, 405):
        reason = "Workers AI route unavailable. Check the run URL and account ID."
    else:
        reason = "Image request rejected. Check the prompt, dimensions and input image."
    suffix = f", code {code}" if code.isdecimal() and len(code) <= 8 else ""
    raise ProviderRejected(f"Cloudflare (HTTP {status}{suffix}): {reason}")


def cloudflare_image(prompt, settings_dict, source=None):
    w,h=dimensions(settings_dict["aspect_ratio"],settings_dict["resolution"])
    parts={"prompt":(None,prompt),"width":(None,str(w)),"height":(None,str(h))}
    if settings_dict.get("guidance_scale") is not None:
        parts["guidance"]=(None,str(settings_dict["guidance_scale"]))
    if settings_dict.get("seed") is not None: parts["seed"]=(None,str(settings_dict["seed"]))
    if source:
        mime,ext=media.image_type(source)
        parts["input_image_0"]=(f"source.{ext}",source,mime)
    try:
        r=httpx.post(CF_URL.format(settings.CLOUDFLARE_ACCOUNT_ID),headers={"Authorization":f"Bearer {settings.CLOUDFLARE_API_TOKEN}"},files=parts,timeout=120)
        payload=cloudflare_response(r)
        result=payload.get("result",payload)

        data=base64.b64decode(result["image"],validate=True)
        if len(data)>media.MAX_IMAGE: raise ProviderRejected("Generated image exceeds the storage limit.")
        _,ext=media.image_type(data)
        return data,ext
    except httpx.TimeoutException:
        raise ProviderUnknown("Cloudflare timed out. Check usage before resubmitting.") from None
    except httpx.HTTPError:
        raise ProviderUnknown("Cloudflare network failure. Check usage before resubmitting.") from None
    except (KeyError, ValueError, TypeError, media.HTTPException):
        raise ProviderUnknown("Invalid Cloudflare image response. Check provider usage before another request.") from None

def mh_request(method, path, **kwargs):
    try:
        response=httpx.request(method,MH_URL+path,headers={"Authorization":f"Bearer {settings.MAGIC_HOUR_API_KEY}"},timeout=30,**kwargs)
        return response_json(response)
    except httpx.HTTPError:
        raise ProviderUnknown("Magic Hour request outcome unknown. Check project history before replacing it.") from None

def trusted_media_url(url):
    p=urlsplit(url)
    host=p.hostname or ""
    if p.scheme!="https" or p.username or p.password or p.port not in (None,443) or not any(host==d or host.endswith("."+d) for d in ("magichour.ai","amazonaws.com","r2.cloudflarestorage.com","storage.googleapis.com")):
        raise ProviderRejected("Unexpected provider media host.")
    return url

def upload_image(source):
    mime,ext=media.image_type(source)
    result=mh_request("POST","/files/upload-urls",json={"items":[{"type":"image","extension":ext}]})
    item=result["items"][0]
    try:
        r=httpx.put(trusted_media_url(item["upload_url"]),content=source,timeout=60)
        if not r.is_success: raise ProviderRejected("Magic Hour image upload was rejected.")
    except httpx.HTTPError:
        raise ProviderRejected("Source image upload failed.") from None
    return item["file_path"]

def magic_submit(prompt, options, model, request_id, source=None):
    body={"end_seconds":options["duration"],"style":{"prompt":prompt},"resolution":options["resolution"],"model":model}
    if model == "ltx-2.5": body["audio"] = False
    endpoint="/text-to-video"
    if source:
        endpoint="/image-to-video"
        body["assets"]={"image_file_path":upload_image(source)}
        # Image-to-video derives its framing from the source; do not send an undocumented ratio.
    else:
        body["aspect_ratio"]=options["aspect_ratio"]
    # Magic Hour accepts Idempotency-Key on creation, but this app never resends automatically.
    try:
        r=httpx.post(MH_URL+endpoint,headers={"Authorization":f"Bearer {settings.MAGIC_HOUR_API_KEY}","Idempotency-Key":request_id},json=body,timeout=30)
        v=response_json(r)
        if not v.get("id"): raise ProviderUnknown("Missing Magic Hour project ID.")
        return v
    except httpx.HTTPError:
        raise ProviderUnknown("Magic Hour submit outcome unknown. Check project history before another attempt.") from None

def magic_status(job_id):
    if not job_id or not all(c.isalnum() or c in "_-" for c in job_id): raise ProviderRejected("Invalid provider job ID.")
    return mh_request("GET",f"/video-projects/{job_id}")

def download_video(url):
    with httpx.stream("GET",trusted_media_url(url),timeout=120) as r:
        if not r.is_success: raise ProviderUnknown("Download temporarily unavailable.")
        total=bytearray()
        for chunk in r.iter_bytes():
            total.extend(chunk)
            if len(total)>media.MAX_VIDEO: raise ProviderRejected("Output exceeds the video storage limit.")
        if len(total)<12 or total[4:8]!=b"ftyp": raise ProviderRejected("Provider did not return an MP4 file.")
        return bytes(total)
