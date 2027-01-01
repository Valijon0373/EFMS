from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import (
    admin,
    auth,
    cms,
    diagnostic,
    progress,
    reports,
    teacher,
    tutor,
    virtual_patient,
    writing,
    vocab,
)
from app.core.config import get_settings
from app.db.seed import seed_database
from app.db.session import AsyncSessionLocal, init_db

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_database(session)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0-mvp",
    description=(
        "Educational platform API for teaching professional English (CEFR A2–C1) "
        "to medical students. NOT for clinical diagnosis, treatment, or real patient data."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(diagnostic.router, prefix=prefix)
app.include_router(cms.router, prefix=prefix)
app.include_router(vocab.router, prefix=prefix)
app.include_router(tutor.router, prefix=prefix)
app.include_router(virtual_patient.router, prefix=prefix)
app.include_router(writing.router, prefix=prefix)
app.include_router(teacher.router, prefix=prefix)
app.include_router(progress.router, prefix=prefix)
app.include_router(reports.router, prefix=prefix)
app.include_router(admin.router, prefix=prefix)


@app.get("/health", tags=["Health"])
async def health():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "ai_provider_mode": settings.effective_ai_mode,
        "models_configured": {
            "fast": settings.AI_MODEL_FAST,
            "quality": settings.AI_MODEL_QUALITY,
            "voice": settings.AI_MODEL_VOICE,
        },
    }
