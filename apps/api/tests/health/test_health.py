from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.health.repository import DatabaseUnreachableError
from app.health.router import get_health_repository
from app.main import app


class AnsweringRepository:
    async def pgvector_version(self) -> str:
        return "0.8.0"


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_health_is_ok_when_the_database_answers(client: TestClient) -> None:
    app.dependency_overrides[get_health_repository] = AnsweringRepository

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok", "pgvector": "0.8.0"}


class FailingRepository:
    async def pgvector_version(self) -> str:
        raise DatabaseUnreachableError


def test_health_is_an_error_when_the_database_does_not_answer(client: TestClient) -> None:
    app.dependency_overrides[get_health_repository] = FailingRepository

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "unreachable"}
