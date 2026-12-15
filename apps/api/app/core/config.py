from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError

# The repo root, where .env lives: apps/api/app/core/config.py is four folders below it.
REPO_ROOT = Path(__file__).resolve().parents[4]

# Hosts where a URL with no TLS is allowed: only the local Postgres.
LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
# Query keys that make libpq connect somewhere other than the URL's host.
REDIRECTING_KEYS = {"host", "hostaddr", "service", "servicefile"}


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
    def database_url_is_safe(cls, value: str) -> str:
        """Fail closed, so libpq never falls back to sslmode=prefer:

        - the URL must parse, and the error never shows it;
        - its query must not send the connection elsewhere (REDIRECTING_KEYS);
        - a host that is not local needs sslmode=require&channel_binding=require.
        """
        try:
            url = make_url(value)
        except ArgumentError, ValueError:
            raise ValueError("DATABASE_URL is not a valid database URL") from None
        if REDIRECTING_KEYS & url.query.keys():
            raise ValueError(
                "DATABASE_URL must not have host, hostaddr, service or servicefile in its query"
            )
        if url.host in LOCAL_HOSTS:
            return value
        has_tls = url.query.get("sslmode") == "require"
        has_channel_binding = url.query.get("channel_binding") == "require"
        if not (has_tls and has_channel_binding):
            raise ValueError(
                "a DATABASE_URL that is not local must end in "
                "?sslmode=require&channel_binding=require"
            )
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
