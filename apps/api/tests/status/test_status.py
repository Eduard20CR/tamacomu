from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app
from app.status.repository import DatabaseUnreachableError
from app.status.router import get_status_repository


class AnsweringRepository:
    def pgvector_version(self) -> str:
        return "0.8.0"


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    # The API loads its settings when it starts; the fake repository never connects.
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/db")
    monkeypatch.setenv("COGNITO_REGION", "us-east-1")
    monkeypatch.setenv("COGNITO_USER_POOL_ID", "us-east-1_TestPool")
    monkeypatch.setenv("COGNITO_CLIENT_ID", "test-client-id")
    get_settings.cache_clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    get_settings.cache_clear()


def test_status_is_ok_when_the_database_answers(client: TestClient) -> None:
    app.dependency_overrides[get_status_repository] = AnsweringRepository

    response = client.get("/api/status")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok", "pgvector": "0.8.0"}


class FailingRepository:
    def pgvector_version(self) -> str:
        raise DatabaseUnreachableError


def test_status_is_an_error_when_the_database_does_not_answer(client: TestClient) -> None:
    app.dependency_overrides[get_status_repository] = FailingRepository

    response = client.get("/api/status")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unreachable"}


def test_status_is_only_under_the_api_prefix(client: TestClient) -> None:
    # Paths without /api belong to the web's pages.
    app.dependency_overrides[get_status_repository] = AnsweringRepository

    response = client.get("/status")

    assert response.status_code == 404
