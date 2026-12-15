from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.main import app


@pytest.fixture
def no_database_url(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """No DATABASE_URL in the environment, ignoring any .env."""
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.mark.usefixtures("no_database_url")
def test_the_api_refuses_to_start_without_a_database_url() -> None:
    with pytest.raises(ValidationError, match="database_url"), TestClient(app):
        pass


def test_the_api_reads_its_own_env_file_not_the_repo_root_one() -> None:
    api_folder = Path(__file__).resolve().parents[2]
    assert Settings.model_config["env_file"] == api_folder / ".env"
