
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class IdentityFields(BaseModel):
    personality: str = Field(default="", max_length=100)
    description: str = Field(default="", max_length=2000)
    category: str = Field(default="", max_length=100)
    tone: str = Field(default="", max_length=100)
    positioning: str = Field(default="", max_length=150)
    typography: str = Field(default="", max_length=150)
    guidelines: str = Field(default="", max_length=4000)


class BrandCreate(IdentityFields):
    name: str = Field(min_length=1, max_length=100)
    industry: str = Field(min_length=1, max_length=100)
    audience: str = Field(min_length=1, max_length=255)
    style: str = Field(default="Modern", max_length=100)
    colors: list[str] = Field(min_length=3, max_length=3)


class BrandUpdate(BaseModel):
    personality: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=100)
    tone: str | None = Field(default=None, max_length=100)
    positioning: str | None = Field(default=None, max_length=150)
    typography: str | None = Field(default=None, max_length=150)
    guidelines: str | None = Field(default=None, max_length=4000)
    name: str | None = Field(default=None, max_length=100)
    industry: str | None = Field(default=None, max_length=100)
    audience: str | None = Field(default=None, max_length=255)
    style: str | None = Field(default=None, max_length=100)
    colors: list[str] | None = Field(default=None, min_length=3, max_length=3)


class BrandResponse(IdentityFields):
    id: int
    name: str
    industry: str
    audience: str
    style: str
    colors: list[str]
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
