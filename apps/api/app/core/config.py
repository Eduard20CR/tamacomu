from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# The repo root, where .env lives.
REPO_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=REPO_ROOT / ".env", extra="ignore")

    # Neon: paste the URL as Neon gives it, with ?sslmode=require&channel_binding=require.
    database_url: str


@lru_cache
def get_settings() -> Settings:
    return Settings()
