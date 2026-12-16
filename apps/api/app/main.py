from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import get_settings
from app.health.router import router as health_router


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    # Load the settings now, so a missing DATABASE_URL stops the API from starting.
    get_settings()
    yield


app = FastAPI(title="Tamagumi API", lifespan=lifespan)
# Every API path starts with /api, so it never shares a URL with a web page.
app.include_router(health_router, prefix="/api")
