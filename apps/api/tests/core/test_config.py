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
    with pytest.raises(ValidationError, match="sslmode=require&channel_binding=require"):
        Settings(database_url=f"postgresql://{NEON_HOST}?sslmode=require")


def test_a_remote_url_with_another_sslmode_is_refused() -> None:
    with pytest.raises(ValidationError, match="sslmode=require&channel_binding=require"):
        Settings(
            database_url=f"postgresql://{NEON_HOST}?sslmode=verify-full&channel_binding=require"
        )


@pytest.mark.parametrize(
    "query",
    [
        "host=evil.example.com",
        "hostaddr=203.0.113.5",
        "service=neon",
        "servicefile=/tmp/pg_service.conf",
    ],
)
def test_a_url_whose_query_sends_the_connection_elsewhere_is_refused(query: str) -> None:
    # libpq connects where the query says, not to the local host in the URL.
    with pytest.raises(ValidationError, match="host, hostaddr, service or servicefile"):
        Settings(database_url=f"postgresql://user:secret@localhost/db?{query}")


def test_a_url_that_cannot_be_parsed_is_a_settings_error_that_hides_it() -> None:
    with pytest.raises(ValidationError) as error:
        Settings(database_url="not a url with secret")

    assert "secret" not in str(error.value)


def test_a_url_with_a_bad_port_is_a_settings_error_that_hides_it() -> None:
    with pytest.raises(ValidationError) as error:
        Settings(database_url="postgresql://u:secret@h.neon.tech:secret/db")

    assert "secret" not in str(error.value)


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
