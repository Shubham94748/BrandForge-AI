
from contextlib import asynccontextmanager
from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from app.models.generation import Generation
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base

# Import models before creating tables
from app.models import User, Brand

from app.routes.auth import router as auth_router
from app.routes.brands import router as brands_router
from app.routes.generation import router as generation_router
from app.routes.workspace import router as workspace_router
from app.models.asset import BrandAsset


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create database tables for initial development
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for BrandForge AI",
    version="0.1.0",
    lifespan=lifespan
)


def frontend_origins(origin: str) -> list[str]:
    # Only add equivalent loopback aliases on the configured scheme and port.
    # A deployed/non-local frontend retains its exact configured origin.
    origin = origin.rstrip("/")
    origins = [origin]
    parsed = urlsplit(origin)
    if (parsed.scheme in ("http", "https")
            and parsed.hostname in ("localhost", "127.0.0.1", "::1")
            and not parsed.path and not parsed.query and not parsed.fragment
            and parsed.username is None and parsed.password is None):
        port = f":{parsed.port}" if parsed.port is not None else ""
        origins.extend(f"{parsed.scheme}://{host}{port}"
                       for host in ("localhost", "127.0.0.1", "[::1]"))
    return list(dict.fromkeys(origins))


@app.exception_handler(OperationalError)
async def database_unavailable(request: Request, exc: OperationalError):
    # Never expose SQL, credentials, or driver details in API responses.
    return JSONResponse(status_code=503, content={
        "detail": "Database connection unavailable. Check that PostgreSQL is running."
    })


@app.exception_handler(SQLAlchemyError)
async def database_failure(request: Request, exc: SQLAlchemyError):
    return JSONResponse(status_code=503, content={"detail": "Database operation failed. Refresh history before retrying."})


app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins(settings.FRONTEND_URL),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"]
)


app.include_router(auth_router)
app.include_router(brands_router)
app.include_router(generation_router)
app.include_router(workspace_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to BrandForge AI API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "BrandForge AI"
    }
