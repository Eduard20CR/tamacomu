from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

# The repo root, where .env lives: apps/api/app/core/config.py is four folders below it.
REPO_ROOT = Path(__file__).resolve().parents[4]

# Hosts where a URL with no TLS is allowed: only the local Postgres.
LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


class Settings(BaseSettings):
    """The API's settings, read from the environment or the repo's `.env`."""

    # hide_input_in_errors: a refused DATABASE_URL must not print its password.
    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env", extra="ignore", hide_input_in_errors=True
    )

    # A libpq URL. On Neon it keeps ?sslmode=require&channel_binding=require.
    database_url: str

    @field_validator("database_url")
    @classmethod
    def remote_database_needs_tls_and_channel_binding(cls, value: str) -> str:
        """Fail closed: without these, libpq would fall back to sslmode=prefer."""
        url = make_url(value)
        if url.host in LOCAL_HOSTS:
            return value
        if url.query.get("sslmode") not in {"require", "verify-ca", "verify-full"} or (
            url.query.get("channel_binding") != "require"
        ):
            raise ValueError(
                "a DATABASE_URL that is not local must end in "
                "?sslmode=require&channel_binding=require"
            )
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
