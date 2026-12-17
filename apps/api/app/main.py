from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import get_settings
from app.status.router import router as status_router
from app.users.router import router as users_router


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    # Load the settings now, so a missing DATABASE_URL stops the API from starting.
    get_settings()
    yield


app = FastAPI(title="Tamagumi API", lifespan=lifespan)
# Every API path starts with /api, so it never shares a URL with a web page.
app.include_router(status_router, prefix="/api")
app.include_router(users_router, prefix="/api")
