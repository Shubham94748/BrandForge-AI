
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.brand import Brand
from app.models.user import User
from app.models.generation import Generation
from app.models.asset import BrandAsset
from app.services import media
from app.schemas.brand import (
    BrandCreate,
    BrandUpdate,
    BrandResponse
)
from app.security import get_current_user


router = APIRouter(
    prefix="/api/brands",
    tags=["Brands"]
)


@router.post(
    "/",
    response_model=BrandResponse,
    status_code=status.HTTP_201_CREATED
)
def create_brand(
    data: BrandCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    brand = Brand(
        **data.model_dump(),
        user_id=current_user.id
    )

    db.add(brand)
    db.commit()
    db.refresh(brand)

    return brand


@router.get("/", response_model=list[BrandResponse])
def get_brands(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Brand).filter(
        Brand.user_id == current_user.id
    ).order_by(Brand.created_at.desc()).all()


@router.get("/{brand_id}", response_model=BrandResponse)
def get_brand(
    brand_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    brand = db.query(Brand).filter(
        Brand.id == brand_id,
        Brand.user_id == current_user.id
    ).first()

    if not brand:
        raise HTTPException(
            status_code=404,
            detail="Brand not found"
        )

    return brand


@router.put("/{brand_id}", response_model=BrandResponse)
def update_brand(
    brand_id: int,
    data: BrandUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    brand = db.query(Brand).filter(
        Brand.id == brand_id,
        Brand.user_id == current_user.id
    ).first()

    if not brand:
        raise HTTPException(
            status_code=404,
            detail="Brand not found"
        )

    updates = data.model_dump(exclude_unset=True)
    if any(value is None for value in updates.values()):
        raise HTTPException(status_code=422, detail="Brand fields cannot be null.")

    for field, value in updates.items():
        setattr(brand, field, value)

    db.commit()
    db.refresh(brand)

    return brand


@router.delete("/{brand_id}")
def delete_brand(
    brand_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    brand = db.query(Brand).filter(
        Brand.id == brand_id,
        Brand.user_id == current_user.id
    ).first()

    if not brand:
        raise HTTPException(
            status_code=404,
            detail="Brand not found"
        )

    generations = db.query(Generation).filter_by(brand_id=brand.id, user_id=current_user.id).all()
    if any(g.status in ("PENDING", "SUBMITTED", "PROCESSING") for g in generations):
        raise HTTPException(409, "Wait for active generations before deleting this brand.")
    keys = [a.storage_key for a in db.query(BrandAsset).filter_by(brand_id=brand.id, user_id=current_user.id)]
    for generation in generations:
        if generation.provider != "runpod":
            keys.extend(generation.output_keys or [])
            keys.append(generation.input_key)
    db.delete(brand)
    db.commit()
    for key in keys:
        media.remove(key)

    return {
        "message": "Brand deleted successfully"
    }
