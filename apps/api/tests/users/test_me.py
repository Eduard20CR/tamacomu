import uuid
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.core.auth import get_cognito_sub
from app.core.config import Settings, get_settings
from app.main import app
from app.users.models import User
from app.users.names import ADJECTIVES, NOUNS
from app.users.router import get_user_repository

SUB = "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b"


class InMemoryUserRepository:
    """Stands in for `users`: one row per cognito_sub, like its unique constraint."""

    def __init__(self) -> None:
        self.users: dict[str, User] = {}

    def find_by_cognito_sub(self, cognito_sub: str) -> User | None:
        return self.users.get(cognito_sub)

    def insert_if_missing(self, cognito_sub: str, name: str) -> None:
        self.users.setdefault(
            cognito_sub, User(id=uuid.uuid4(), cognito_sub=cognito_sub, name=name)
        )


@pytest.fixture
def repository() -> InMemoryUserRepository:
    return InMemoryUserRepository()


@pytest.fixture
def client(
    monkeypatch: pytest.MonkeyPatch, repository: InMemoryUserRepository
) -> Iterator[TestClient]:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/db")
    monkeypatch.setenv("COGNITO_REGION", "us-east-1")
    monkeypatch.setenv("COGNITO_USER_POOL_ID", "us-east-1_TestPool")
    monkeypatch.setenv("COGNITO_CLIENT_ID", "test-client-id")
    get_settings.cache_clear()
    app.dependency_overrides[get_user_repository] = lambda: repository
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    get_settings.cache_clear()


def logged_in_as(sub: str) -> None:
    app.dependency_overrides[get_cognito_sub] = lambda: sub


def test_the_first_call_creates_the_user_with_a_random_name(client: TestClient) -> None:
    logged_in_as(SUB)

    response = client.get("/api/me")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"id", "name"}
    uuid.UUID(body["id"])
    adjective, noun = body["name"].split(" ")
    assert adjective in ADJECTIVES
    assert noun in NOUNS


def test_a_later_call_answers_the_same_user(client: TestClient) -> None:
    logged_in_as(SUB)
    first = client.get("/api/me").json()

    response = client.get("/api/me")

    assert response.status_code == 200
    assert response.json() == first


def test_an_existing_user_keeps_their_name(
    client: TestClient, repository: InMemoryUserRepository
) -> None:
    user_id = uuid.uuid4()
    repository.users[SUB] = User(id=user_id, cognito_sub=SUB, name="Sleepy Mango")
    logged_in_as(SUB)

    response = client.get("/api/me")

    assert response.json() == {"id": str(user_id), "name": "Sleepy Mango"}


class RaceLostUserRepository(InMemoryUserRepository):
    """Another call inserts the User between this call's lookup and its insert."""

    def __init__(self, winner: User) -> None:
        super().__init__()
        self._winner = winner

    def insert_if_missing(self, cognito_sub: str, name: str) -> None:
        self.users[cognito_sub] = self._winner
        super().insert_if_missing(cognito_sub, name)


def test_a_call_that_loses_the_race_answers_the_winners_user(client: TestClient) -> None:
    winner = User(id=uuid.uuid4(), cognito_sub=SUB, name="Brave Otter")
    app.dependency_overrides[get_user_repository] = lambda: RaceLostUserRepository(winner)
    logged_in_as(SUB)

    response = client.get("/api/me")

    assert response.json() == {"id": str(winner.id), "name": "Brave Otter"}


def test_without_a_token_it_is_unauthorized(client: TestClient) -> None:
    response = client.get("/api/me")

    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.json() == {"detail": "Not authenticated"}
