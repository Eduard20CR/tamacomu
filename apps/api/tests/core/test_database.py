from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import QueuePool

from app.core.config import get_settings
from app.core.database import get_engine, get_sessionmaker
from app.main import app

# Nothing listens on port 1, so the connection is refused at once.
NEON_STYLE_URL = "postgresql://user:pass@127.0.0.1:1/db?sslmode=require&channel_binding=require"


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
