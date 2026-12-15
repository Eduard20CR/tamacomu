from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.main import app

NEON_HOST = "user:secret@ep-x-pooler.eu-central-1.aws.neon.tech/db"


@pytest.fixture(autouse=True)
def no_env_file(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_a_remote_url_without_tls_and_channel_binding_is_refused() -> None:
    with pytest.raises(ValidationError, match="sslmode=require&channel_binding=require"):
        Settings(database_url=f"postgresql://{NEON_HOST}")


def test_a_remote_url_that_only_asks_for_tls_is_refused() -> None:
    with pytest.raises(ValidationError):
        Settings(database_url=f"postgresql://{NEON_HOST}?sslmode=require")


def test_a_remote_url_with_neons_query_is_accepted() -> None:
    url = f"postgresql://{NEON_HOST}?sslmode=require&channel_binding=require"

    assert Settings(database_url=url).database_url == url


@pytest.mark.parametrize("host", ["localhost", "127.0.0.1", "[::1]"])
def test_a_local_url_without_a_query_is_accepted(host: str) -> None:
    url = f"postgresql://user:pass@{host}:5432/db"

    assert Settings(database_url=url).database_url == url


def test_the_error_does_not_show_the_password() -> None:
    with pytest.raises(ValidationError) as error:
        Settings(database_url=f"postgresql://{NEON_HOST}")

    assert "secret" not in str(error.value)


def test_the_api_refuses_to_start_with_an_unsafe_remote_url(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("DATABASE_URL", f"postgresql://{NEON_HOST}")

    with pytest.raises(ValidationError), TestClient(app):
        pass
