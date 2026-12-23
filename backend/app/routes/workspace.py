from fastapi import APIRouter, Depends, HTTPException, File, Form, UploadFile
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy.orm import Session
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from app.database import get_db
from app.config import settings
from app.security import get_current_user, verify_password, hash_password
from app.models.brand import Brand
from app.models.asset import BrandAsset
from app.models.generation import Generation
from app.services import media
from app.schemas.user import UserResponse
from app.services.generation_service import to_out

router = APIRouter(prefix="/api", tags=["Workspace"])

def owned(db, user, brand_id):
    b = db.query(Brand).filter_by(id=brand_id, user_id=user.id).first()
    if not b: raise HTTPException(404, "Brand not found")
    return b

def asset_out(a):
    return {"id":a.id,"kind":a.kind,"filename":a.filename,"mime":a.mime,"size":a.size,"url":f"/api/brands/{a.brand_id}/assets/{a.id}/file"}

@router.get("/brands/{brand_id}/assets")
def list_assets(brand_id: int, db: Session=Depends(get_db), user=Depends(get_current_user)):
    owned(db,user,brand_id)
    return [asset_out(a) for a in db.query(BrandAsset).filter_by(brand_id=brand_id,user_id=user.id).order_by(BrandAsset.id.desc()).all()]

@router.post("/brands/{brand_id}/assets", status_code=201)
def upload_asset(brand_id: int, image: UploadFile=File(...), kind: str=Form("asset"), db: Session=Depends(get_db), user=Depends(get_current_user)):
    owned(db,user,brand_id)
    if kind not in ("logo","asset"): raise HTTPException(422,"Invalid asset kind.")
    data,mime,ext=media.read_image(image)
    key=media.save(user.id,data,ext)
    a=BrandAsset(brand_id=brand_id,user_id=user.id,kind=kind,filename=(image.filename or "image")[:255],storage_key=key,mime=mime,size=len(data))
    db.add(a)
    try: db.commit()
    except Exception:
        db.rollback(); media.remove(key); raise
    db.refresh(a)
    return asset_out(a)

def get_asset(db,user,brand_id,asset_id):
    owned(db,user,brand_id)
    a=db.query(BrandAsset).filter_by(id=asset_id,brand_id=brand_id,user_id=user.id).first()
    if not a: raise HTTPException(404,"Asset not found.")
    return a

@router.get("/brands/{brand_id}/assets/{asset_id}/file")
def asset_file(brand_id:int,asset_id:int,db:Session=Depends(get_db),user=Depends(get_current_user)):
    a=get_asset(db,user,brand_id,asset_id)
    return media.file(a.storage_key,a.mime)

@router.delete("/brands/{brand_id}/assets/{asset_id}",status_code=204)
def delete_asset(brand_id:int,asset_id:int,db:Session=Depends(get_db),user=Depends(get_current_user)):
    a=get_asset(db,user,brand_id,asset_id)
    key=a.storage_key
    db.delete(a);db.commit();media.remove(key)

class ProfileInput(BaseModel):
    name: str = Field(min_length=2,max_length=100)
    email: EmailStr
    notify_generation: bool
    notify_product: bool

class PasswordInput(BaseModel):
    current_password: str = Field(min_length=1,max_length=128)
    new_password: str = Field(min_length=8,max_length=128)

@router.get("/settings")
def get_settings(user=Depends(get_current_user)):
    return {"name":user.name,"email":user.email,"notify_generation":user.notify_generation,"notify_product":user.notify_product,
             "cloudflare_configured":settings.cloudflare_configured,
             "magic_hour_configured":settings.magic_hour_configured}

@router.put("/settings",response_model=UserResponse)
def update_settings(body:ProfileInput,db:Session=Depends(get_db),user=Depends(get_current_user)):
    user.name=body.name.strip()
    if len(user.name)<2: raise HTTPException(422,"Enter a valid name.")
    user.email=str(body.email).lower()
    user.notify_generation=body.notify_generation;user.notify_product=body.notify_product
    try: db.commit()
    except IntegrityError:
        db.rollback();raise HTTPException(409,"Email already registered.") from None
    db.refresh(user)
    return user

@router.put("/settings/password",status_code=204)
def change_password(body:PasswordInput,db:Session=Depends(get_db),user=Depends(get_current_user)):
    if not verify_password(body.current_password,user.hashed_password): raise HTTPException(401,"Incorrect current password.")
    user.hashed_password=hash_password(body.new_password);db.commit()

@router.get("/dashboard")
def dashboard(db:Session=Depends(get_db),user=Depends(get_current_user)):
    q=db.query(Generation).filter_by(user_id=user.id)
    counts=dict(q.with_entities(Generation.generation_type,func.count(Generation.id)).group_by(Generation.generation_type).all())
    recent=[to_out(g) for g in q.order_by(Generation.id.desc()).limit(6).all()]
    return {"brands":db.query(Brand).filter_by(user_id=user.id).count(),"images":counts.get("image",0),"videos":counts.get("video",0),"recent":recent}
