"""Additive module migration. Run once before upgrading an existing database."""
from sqlalchemy import inspect, text
from app.main import Base, engine

def upgrade():
    if engine.dialect.name != "postgresql":
        raise RuntimeError("This migration requires PostgreSQL.")
    with engine.begin() as conn:
        Base.metadata.create_all(bind=conn)
        changes = {
            "brands": {k: f"VARCHAR({n}) NOT NULL DEFAULT ''" for k,n in {
                "personality":100,"description":2000,"category":100,"tone":100,"positioning":150,
                "typography":150,"guidelines":4000}.items()},
            "users": {"notify_generation":"BOOLEAN NOT NULL DEFAULT TRUE", "notify_product":"BOOLEAN NOT NULL DEFAULT FALSE"},
            "generations": {
                "provider":"VARCHAR(30) NOT NULL DEFAULT 'runpod'",
                "credits_charged":"INTEGER",
                "model_name":"VARCHAR(100)",
                "input_key":"TEXT",
                "retry_count":"INTEGER NOT NULL DEFAULT 0",
                "completed_at":"TIMESTAMP WITH TIME ZONE",
            },
        }
        for table, columns in changes.items():
            for name, definition in columns.items():
                conn.execute(text(f'ALTER TABLE "{table}" ADD COLUMN IF NOT EXISTS "{name}" {definition}'))
        conn.execute(text("UPDATE generations SET model_name = CASE WHEN generation_type = 'video' THEN 'wan-2.1' ELSE 'sdxl' END WHERE model_name IS NULL"))
        conn.execute(text("ALTER TABLE generations ALTER COLUMN model_name SET NOT NULL"))
    print("Module migration complete; existing records preserved.")
if __name__ == "__main__":
    upgrade()
