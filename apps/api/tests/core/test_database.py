import asyncio
import ssl
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.pool import QueuePool

from app.core.config import get_settings
from app.core.database import get_engine, get_sessionmaker
from app.main import app

# Nothing listens on port 1, so the connection is refused at once.
NEON_STYLE_URL = "postgresql://user:pass@127.0.0.1:1/db?sslmode=require&channel_binding=require"
LOCAL_URL = "postgresql://user:pass@127.0.0.1:1/db"


class _ConnectCapturedError(Exception):
    """Stops the connection once its arguments are captured, so no database is needed."""


def _arguments_given_to_the_driver() -> dict[str, Any]:
    """The keyword arguments the engine passes to asyncpg when it opens a connection."""
    engine = get_engine()
    captured: dict[str, Any] = {}

    def capture(_dialect: Any, _record: Any, _cargs: Any, cparams: dict[str, Any]) -> None:
        captured.update(cparams)
        raise _ConnectCapturedError

    event.listen(engine.sync_engine, "do_connect", capture)

    async def connect() -> None:
        async with engine.connect():
            pass

    with pytest.raises(_ConnectCapturedError):
        asyncio.run(connect())
    return captured


def _clear_caches() -> None:
    get_sessionmaker.cache_clear()
    get_engine.cache_clear()
    get_settings.cache_clear()


@pytest.fixture
def lambda_settings(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """The settings a Lambda would get: a Neon connection string and a one-connection pool."""
    monkeypatch.setenv("DATABASE_URL", NEON_STYLE_URL)
    monkeypatch.setenv("DATABASE_POOL_SIZE", "1")
    monkeypatch.setenv("DATABASE_MAX_OVERFLOW", "0")
    _clear_caches()
    yield
    _clear_caches()


@pytest.mark.usefixtures("lambda_settings")
def test_health_is_an_error_when_a_neon_connection_string_does_not_answer() -> None:
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unreachable"}


@pytest.mark.usefixtures("lambda_settings")
def test_the_pool_size_comes_from_the_settings() -> None:
    pool = get_engine().pool

    assert isinstance(pool, QueuePool)
    assert pool.size() == 1
    assert pool._max_overflow == 0  # QueuePool has no public getter for it


@pytest.mark.usefixtures("lambda_settings")
def test_a_neon_connection_verifies_the_server_certificate_and_hostname() -> None:
    arguments = _arguments_given_to_the_driver()

    assert "channel_binding" not in arguments
    assert "sslmode" not in arguments
    tls = arguments["ssl"]
    assert isinstance(tls, ssl.SSLContext)
    assert tls.verify_mode == ssl.CERT_REQUIRED
    assert tls.check_hostname is True


def test_a_local_connection_string_without_sslmode_does_not_require_tls(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DATABASE_URL", LOCAL_URL)
    _clear_caches()
    try:
        arguments = _arguments_given_to_the_driver()
    finally:
        _clear_caches()

    assert "ssl" not in arguments


@pytest.mark.usefixtures("lambda_settings")
def test_prepared_statements_are_not_cached_and_have_unique_names_for_pgbouncer() -> None:
    arguments = _arguments_given_to_the_driver()

    assert arguments["statement_cache_size"] == 0
    assert arguments["prepared_statement_cache_size"] == 0
    name = arguments["prepared_statement_name_func"]
    assert name() != name()
