"""Persistent, private local storage. Never mount the directory publicly."""
from pathlib import Path
import uuid
from fastapi import HTTPException, UploadFile
from fastapi.responses import FileResponse
from app.config import settings

MAX_IMAGE = 10 * 1024 * 1024
MAX_VIDEO = 200 * 1024 * 1024

def image_type(data):
    if data.startswith(b"\x89PNG\r\n\x1a\n"): return "image/png", "png"
    if data.startswith(b"\xff\xd8\xff"): return "image/jpeg", "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP": return "image/webp", "webp"
    raise HTTPException(415, "Use a PNG, JPEG or WEBP image.")

def read_image(upload: UploadFile):
    data = upload.file.read(MAX_IMAGE + 1)
    if len(data) > MAX_IMAGE: raise HTTPException(413, "Image must be under 10 MB.")
    mime, ext = image_type(data)
    return data, mime, ext

def path(key):
    root = Path(settings.MEDIA_ROOT).resolve()
    target = (root / key).resolve()
    if not target.is_relative_to(root): raise HTTPException(404, "File not found.")
    return target

def save(user_id, data, extension):
    key = f"users/{user_id}/{uuid.uuid4().hex}.{extension}"
    target = path(key)
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_suffix(target.suffix + ".tmp")
    try:
        temp.write_bytes(data)
        temp.replace(target)
    finally:
        temp.unlink(missing_ok=True)
    return key

def remove(key):
    if key: path(key).unlink(missing_ok=True)

def file(key, mime=None):
    target = path(key)
    if not target.is_file(): raise HTTPException(404, "File not found.")
    return FileResponse(target, media_type=mime, headers={"Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff"})
