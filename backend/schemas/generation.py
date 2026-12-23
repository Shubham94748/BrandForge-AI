from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Base_(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, protected_namespaces=())


class Request_(Base_):
    brand_id: int
    prompt: str = Field(min_length=1, max_length=2000)
    negative_prompt: str | None = Field(None, max_length=1000)
    seed: int | None = Field(None, ge=0, le=2**32 - 1)


class ImageRequest(Request_):
    model_name: Literal["sdxl", "flux-2-klein-9b"] = "flux-2-klein-9b"
    aspect_ratio: Literal["1:1", "4:5", "4:3", "3:4", "16:9", "9:16"] = "1:1"
    resolution: Literal["512", "768", "1024"] = "1024"
    quality: Literal["standard", "high"] = "standard"
    num_outputs: int = Field(1, ge=1, le=4)
    style: str | None = Field(None, max_length=100)
    guidance_scale: float | None = Field(None, ge=1, le=20)
    steps: int | None = Field(None, ge=10, le=50)


class VideoRequest(Request_):
    model_name: Literal["wan-2.1", "ltx-2.5", "wan-2.2"] = "ltx-2.5"
    aspect_ratio: Literal["16:9", "9:16", "1:1"] = "16:9"
    resolution: Literal["480p", "720p"] = "480p"
    duration: Literal[3, 5] = 3


class GenerationOut(Base_):
    id: int
    brand_id: int
    type: str
    status: str
    model_name: str
    provider: str = "runpod"
    credits_charged: int | None = None
    prompt: str
    negative_prompt: str | None
    settings: dict
    output_urls: list[str]
    error_message: str | None
    created_at: datetime
    completed_at: datetime | None


class StatusOut(BaseModel):
    id: int
    status: str
    error_message: str | None