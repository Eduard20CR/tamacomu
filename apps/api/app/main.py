from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import get_settings
from app.health.router import router as health_router


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    # Load the settings now, so a missing DATABASE_URL stops the API from starting.
    get_settings()
    yield


app = FastAPI(title="Tamagumi API", lifespan=lifespan)
app.include_router(health_router)
