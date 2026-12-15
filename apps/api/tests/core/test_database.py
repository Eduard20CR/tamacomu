import asyncio
import ssl
from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.pool import NullPool

from app.core.config import Settings, get_settings
from app.core.database import get_engine, get_sessionmaker
from app.main import app

# Nothing listens on port 1, so the connection is refused at once.
DATABASE_URL = "postgresql+asyncpg://user:pass@127.0.0.1:1/db"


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
def database_env(monkeypatch: pytest.MonkeyPatch) -> Iterator[pytest.MonkeyPatch]:
    """DATABASE_URL set and DATABASE_SSL unset, ignoring any .env. Tests may set more."""
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("DATABASE_URL", DATABASE_URL)
    monkeypatch.delenv("DATABASE_SSL", raising=False)
    _clear_caches()
    yield monkeypatch
    _clear_caches()


def test_health_is_an_error_when_neon_does_not_answer(database_env: pytest.MonkeyPatch) -> None:
    database_env.setenv("DATABASE_SSL", "true")

    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unreachable"}


@pytest.mark.usefixtures("database_env")
def test_the_engine_keeps_no_connections_open_between_requests() -> None:
    assert isinstance(get_engine().pool, NullPool)


def test_a_neon_connection_verifies_the_server_certificate_and_hostname(
    database_env: pytest.MonkeyPatch,
) -> None:
    database_env.setenv("DATABASE_SSL", "true")

    tls = _arguments_given_to_the_driver()["ssl"]

    assert isinstance(tls, ssl.SSLContext)
    assert tls.verify_mode == ssl.CERT_REQUIRED
    assert tls.check_hostname is True


@pytest.mark.usefixtures("database_env")
def test_tls_is_verified_when_database_ssl_is_not_set() -> None:
    tls = _arguments_given_to_the_driver()["ssl"]

    assert isinstance(tls, ssl.SSLContext)
    assert tls.verify_mode == ssl.CERT_REQUIRED
    assert tls.check_hostname is True


def test_a_local_connection_with_database_ssl_false_does_not_use_tls(
    database_env: pytest.MonkeyPatch,
) -> None:
    database_env.setenv("DATABASE_SSL", "false")

    assert "ssl" not in _arguments_given_to_the_driver()


@pytest.mark.usefixtures("database_env")
def test_prepared_statements_are_not_kept_between_transactions_for_pgbouncer() -> None:
    arguments = _arguments_given_to_the_driver()

    assert arguments["statement_cache_size"] == 0
    assert arguments["prepared_statement_cache_size"] == 0
