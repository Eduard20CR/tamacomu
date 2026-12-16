import time
from collections.abc import Iterator
from dataclasses import dataclass
from typing import Annotated, Any

import httpx2
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.auth import get_cognito_sub, get_jwks_client
from app.core.config import Settings, get_settings

REGION = "us-east-1"
USER_POOL_ID = "us-east-1_TestPool"
CLIENT_ID = "test-client-id"
ISSUER = f"https://cognito-idp.{REGION}.amazonaws.com/{USER_POOL_ID}"
SUB = "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b"

USER_POOL_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


@dataclass
class SigningKey:
    key: Any


class UserPoolJwks:
    """Stands in for the fetch of the User Pool's JWKS: it holds only the test public key."""

    def get_signing_key_from_jwt(self, _token: str) -> SigningKey:
        return SigningKey(USER_POOL_KEY.public_key())


def access_token(key: rsa.RSAPrivateKey = USER_POOL_KEY, **changes: Any) -> str:
    now = int(time.time())
    claims = {
        "sub": SUB,
        "iss": ISSUER,
        "client_id": CLIENT_ID,
        "token_use": "access",
        "scope": "openid email profile",
        "iat": now,
        "exp": now + 3600,
        **changes,
    }
    return jwt.encode(claims, key, algorithm="RS256", headers={"kid": "test-key"})


whoami_app = FastAPI()


@whoami_app.get("/whoami")
def whoami(sub: Annotated[str, Depends(get_cognito_sub)]) -> dict[str, str]:
    return {"sub": sub}


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/db")
    monkeypatch.setenv("COGNITO_REGION", REGION)
    monkeypatch.setenv("COGNITO_USER_POOL_ID", USER_POOL_ID)
    monkeypatch.setenv("COGNITO_CLIENT_ID", CLIENT_ID)
    get_settings.cache_clear()
    whoami_app.dependency_overrides[get_jwks_client] = UserPoolJwks
    with TestClient(whoami_app) as test_client:
        yield test_client
    whoami_app.dependency_overrides.clear()
    get_settings.cache_clear()


def test_a_valid_access_token_gives_its_sub(client: TestClient) -> None:
    response = client.get("/whoami", headers={"Authorization": f"Bearer {access_token()}"})

    assert response.status_code == 200
    assert response.json() == {"sub": SUB}


def assert_unauthorized(response: httpx2.Response) -> None:
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.json() == {"detail": "Not authenticated"}


def test_no_authorization_header_is_unauthorized(client: TestClient) -> None:
    assert_unauthorized(client.get("/whoami"))


def test_an_authorization_header_that_is_not_bearer_is_unauthorized(client: TestClient) -> None:
    response = client.get("/whoami", headers={"Authorization": f"Basic {access_token()}"})

    assert_unauthorized(response)


@pytest.mark.parametrize(
    "token",
    [
        pytest.param(access_token(exp=int(time.time()) - 1), id="expired"),
        pytest.param(access_token(key=OTHER_KEY), id="wrong signature"),
        pytest.param(
            access_token(iss="https://cognito-idp.us-east-1.amazonaws.com/us-east-1_Other"),
            id="wrong issuer",
        ),
        pytest.param(access_token(client_id="another-client-id"), id="wrong client"),
        pytest.param(access_token(USER_POOL_KEY, **{"token_use": "id"}), id="ID token"),
        pytest.param("not-a-jwt", id="malformed"),
    ],
)
def test_a_token_that_does_not_pass_the_checks_is_unauthorized(
    client: TestClient, token: str
) -> None:
    response = client.get("/whoami", headers={"Authorization": f"Bearer {token}"})

    assert_unauthorized(response)


class UnreachableJwks:
    """Stands in for a User Pool JWKS that cannot be fetched."""

    def get_signing_key_from_jwt(self, _token: str) -> SigningKey:
        raise jwt.PyJWKClientConnectionError("Fail to fetch data from the url, err: timed out")


def test_a_jwks_that_cannot_be_fetched_is_service_unavailable(client: TestClient) -> None:
    whoami_app.dependency_overrides[get_jwks_client] = UnreachableJwks

    response = client.get("/whoami", headers={"Authorization": f"Bearer {access_token()}"})

    assert response.status_code == 503
    assert response.json() == {"detail": "Service Unavailable"}
