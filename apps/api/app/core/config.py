from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# apps/api/app/core/config.py -> the repo root, where .env lives.
REPO_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    """The API's settings, read from the environment or the repo's `.env`."""

    model_config = SettingsConfigDict(env_file=REPO_ROOT / ".env", extra="ignore")

    database_url: str
    database_connect_timeout_seconds: float = 5.0
    # Connections the engine keeps open, and how many more it may open under load.
    # The defaults suit uvicorn on a developer's machine. On Lambda, where a container
    # serves one request at a time, set both so it holds one connection: 1 and 0.
    database_pool_size: int = 5
    database_max_overflow: int = 5


@lru_cache
def get_settings() -> Settings:
    return Settings()
