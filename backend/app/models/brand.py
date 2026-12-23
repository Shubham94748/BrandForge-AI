
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    DateTime,
    ForeignKey,
    JSON
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Brand(Base):
    __tablename__ = "brands"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    industry: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    audience: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    style: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    colors: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
        default=dict
    )

    personality: Mapped[str] = mapped_column(String(100), default="", server_default="")
    description: Mapped[str] = mapped_column(String(2000), default="", server_default="")
    category: Mapped[str] = mapped_column(String(100), default="", server_default="")
    tone: Mapped[str] = mapped_column(String(100), default="", server_default="")
    positioning: Mapped[str] = mapped_column(String(150), default="", server_default="")
    typography: Mapped[str] = mapped_column(String(150), default="", server_default="")
    guidelines: Mapped[str] = mapped_column(String(4000), default="", server_default="")

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    user: Mapped["User"] = relationship(
        back_populates="brands"
    )
