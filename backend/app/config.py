
import re
from pathlib import Path
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "BrandForge AI"

    DATABASE_URL: str = Field(repr=False)

    SECRET_KEY: str = Field(repr=False)
    ALGORITHM: str = "HS256"

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    CLOUDFLARE_ACCOUNT_ID: str = ""
    CLOUDFLARE_API_TOKEN: str = Field(default="", repr=False)
    MAGIC_HOUR_API_KEY: str = Field(default="", repr=False)
    MEDIA_ROOT: str = "media"
    FRONTEND_URL: str = "http://localhost:5173"

    @field_validator("CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN", "MAGIC_HOUR_API_KEY")
    @classmethod
    def clean_credential(cls, value: str) -> str:
        return value.strip()

    @property
    def cloudflare_error(self):
        if not self.CLOUDFLARE_ACCOUNT_ID:
            return "Cloudflare account ID missing. Check backend/.env and restart FastAPI."
        if not re.fullmatch(r"[a-fA-F0-9]{32}", self.CLOUDFLARE_ACCOUNT_ID):
            return "Set CLOUDFLARE_ACCOUNT_ID to the 32 hexadecimal characters from the Cloudflare account dashboard."
        if not re.fullmatch(r"[A-Za-z0-9._~-]+", self.CLOUDFLARE_API_TOKEN):
            return "Set CLOUDFLARE_API_TOKEN to the raw token only, without a command or Bearer prefix."
        if self.CLOUDFLARE_API_TOKEN == self.MAGIC_HOUR_API_KEY:
            return "Cloudflare and Magic Hour require separate credentials."
        return None

    @property
    def cloudflare_configured(self) -> bool:
        return self.cloudflare_error is None

    @property
    def magic_hour_configured(self) -> bool:
        return bool(self.MAGIC_HOUR_API_KEY and self.MAGIC_HOUR_API_KEY != self.CLOUDFLARE_API_TOKEN)

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_file_encoding="utf-8-sig",
        case_sensitive=True,
        extra="ignore",
        hide_input_in_errors=True
    )


settings = Settings()
