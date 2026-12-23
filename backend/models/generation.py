
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    JSON,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import synonym

from app.database import Base


class Generation(Base):
    __tablename__ = "generations"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    brand_id = Column(
        Integer,
        ForeignKey("brands.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    generation_type = Column(
        String(20),
        nullable=False,
    )

    prompt = Column(Text, nullable=False)

    negative_prompt = Column(Text, nullable=True)

    status = Column(
        String(30),
        nullable=False,
        default="PENDING",
        index=True,
    )

    runpod_job_id = Column(
        String(150),
        nullable=True,
        index=True,
    )

    # Preserve the existing DB column names while matching the service contract.
    type = synonym("generation_type")
    job_id = synonym("runpod_job_id")
    output_keys = synonym("outputs")

    provider = Column(String(30), nullable=False, default="runpod", server_default="runpod")
    credits_charged = Column(Integer, nullable=True)
    model_name = Column(String(100), nullable=False)
    input_key = Column(Text, nullable=True)
    retry_count = Column(Integer, nullable=False, default=0, server_default="0")
    completed_at = Column(DateTime(timezone=True), nullable=True)

    style = Column(String(100), nullable=True)

    settings = Column(JSON, nullable=True)

    outputs = Column(JSON, nullable=True)

    error_message = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
