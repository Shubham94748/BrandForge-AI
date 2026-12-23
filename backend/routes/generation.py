from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.database import get_db  # match your project
from app.security import get_current_user
from app.models.brand import Brand  # match your project
from app.models.generation import Generation
from app.schemas.generation import GenerationOut, ImageRequest, StatusOut, VideoRequest
from app.services import generation_service as service, media

router = APIRouter(prefix="/api/generations", tags=["generations"])
MAX_BYTES = 10 * 1024 * 1024


def _own(db, user, generation_id):
    g = db.query(Generation).filter_by(id=generation_id, user_id=user.id).with_for_update().first()
    if not g:
        raise HTTPException(404, "Generation not found")
    return g


def _check_brand(db, user, brand_id):
    if not db.query(Brand).filter_by(id=brand_id, user_id=user.id).first():
        raise HTTPException(404, "Brand not found")


def _read_image(upload: UploadFile):
    data = upload.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image must be under 10 MB")
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return data, "image/png", "png"
    if data.startswith(b"\xff\xd8\xff"):
        return data, "image/jpeg", "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return data, "image/webp", "webp"
    raise HTTPException(415, "Use a PNG, JPEG or WEBP image")


def _create(db, user, kind, request, background, image=None):
    _check_brand(db, user, request.brand_id)
    service.require_configuration(kind,request.model_name)
    return service.to_out(service.create(db, user.id, kind, request, image, background))


@router.post("/image", response_model=GenerationOut, status_code=201)
def text_to_image(body: ImageRequest, background: BackgroundTasks, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return _create(db, user, "image", body, background)


@router.post("/video", response_model=GenerationOut, status_code=201)
def text_to_video(body: VideoRequest, background: BackgroundTasks, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return _create(db, user, "video", body, background)


def _parse(schema, values):
    try:
        return schema(**{k: v for k, v in values.items() if v is not None})
    except ValidationError as exc:
        raise RequestValidationError(exc.errors(include_context=False))


@router.post("/image-to-image", response_model=GenerationOut, status_code=201)
def image_to_image(
    background: BackgroundTasks, image: UploadFile = File(...), brand_id: int = Form(...), prompt: str = Form(...),
    negative_prompt: str | None = Form(None), seed: int | None = Form(None),
    model_name: str = Form("flux-2-klein-9b"), aspect_ratio: str = Form("1:1"), resolution: str = Form("1024"),
    quality: str = Form("standard"), num_outputs: int = Form(1),
    db: Session = Depends(get_db), user=Depends(get_current_user),
):
    values = {k: v for k, v in locals().items() if k not in ("image", "db", "user", "background")}
    return _create(db, user, "image", _parse(ImageRequest, values), background, _read_image(image))


@router.post("/image-to-video", response_model=GenerationOut, status_code=201)
def image_to_video(
    background: BackgroundTasks, image: UploadFile = File(...), brand_id: int = Form(...), prompt: str = Form(...),
    negative_prompt: str | None = Form(None), seed: int | None = Form(None),
    model_name: str = Form("ltx-2.5"), aspect_ratio: str = Form("16:9"), resolution: str = Form("480p"),
    duration: int = Form(3),
    db: Session = Depends(get_db), user=Depends(get_current_user),
):
    values = {k: v for k, v in locals().items() if k not in ("image", "db", "user", "background")}
    return _create(db, user, "video", _parse(VideoRequest, values), background, _read_image(image))


@router.get("/", response_model=list[GenerationOut])
def history(limit: int = 50, offset: int = 0, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = (db.query(Generation).filter_by(user_id=user.id).order_by(Generation.id.desc())
            .offset(max(offset, 0)).limit(min(max(limit, 1), 100)).all())
    return [service.to_out(g) for g in rows]


@router.get("/{generation_id}", response_model=GenerationOut)
def detail(generation_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return service.to_out(_own(db, user, generation_id))


@router.get("/{generation_id}/status", response_model=StatusOut)
def job_status(generation_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    g = service.refresh(db, _own(db, user, generation_id))
    return {"id": g.id, "status": g.status, "error_message": g.error_message}


@router.post("/{generation_id}/retry", response_model=GenerationOut)
def retry(generation_id: int, background: BackgroundTasks, db: Session = Depends(get_db), user=Depends(get_current_user)):
    g = _own(db, user, generation_id)
    if g.status != "FAILED" or g.retry_count >= service.MAX_RETRIES:
        raise HTTPException(409, "This generation can't be retried")
    _check_brand(db, user, g.brand_id)
    service.require_configuration(g.type,g.model_name)
    g.status = "PENDING"  # committed before submission, so a second retry is rejected
    return service.to_out(service.retry(db, g, background))


@router.delete("/{generation_id}", status_code=204)
def remove(generation_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    g = _own(db, user, generation_id)
    if g.status in service.ACTIVE:
        raise HTTPException(409, "Wait for the job to finish before deleting it")
    service.delete(db, g)

@router.get("/{generation_id}/media/{index}")
def generation_media(generation_id:int,index:int,db:Session=Depends(get_db),user=Depends(get_current_user)):
    g=_own(db,user,generation_id)
    keys=g.output_keys or []
    if g.provider=="runpod" or g.status!="COMPLETED" or index<0 or index>=len(keys):
        raise HTTPException(404,"Media not found.")
    return media.file(keys[index])
