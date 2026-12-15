from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# The repo root, where .env lives: apps/api/app/core/config.py is four folders below it.
REPO_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    """The API's settings, read from the environment or the repo's `.env`."""

    model_config = SettingsConfigDict(env_file=REPO_ROOT / ".env", extra="ignore")

    # An asyncpg URL: postgresql+asyncpg://user:password@host:port/database
    database_url: str
    # Connect with TLS and verify the server's certificate and hostname. Only the local
    # Postgres, which has no TLS, sets it to false.
    database_ssl: bool = True


@lru_cache
def get_settings() -> Settings:
    return Settings()
