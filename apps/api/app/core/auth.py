import logging
from functools import lru_cache
from typing import Annotated, Any

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings

logger = logging.getLogger(__name__)

bearer = HTTPBearer(auto_error=False)


@lru_cache
def get_jwks_client() -> jwt.PyJWKClient:
    # One client per process. PyJWT keeps the JWK set in memory, fetches it again
    # after 5 minutes, and again when a token has an unknown kid. The fetch gives up
    # after 5 s, not PyJWT's 30 s, so a hung Cognito does not hold a Lambda request
    # until the gateway gives up.
    return jwt.PyJWKClient(get_settings().cognito_jwks_url, timeout=5)


def get_cognito_sub(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    jwks_client: Annotated[jwt.PyJWKClient, Depends(get_jwks_client)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> str:
    """The `sub` of the Cognito access token sent as `Authorization: Bearer <token>`.

    Answers 401 when there is no token or it fails a check, and 503 when Cognito's
    keys cannot be fetched.
    """
    if credentials is None:
        raise _unauthorized()
    claims = _verify_access_token(credentials.credentials, jwks_client, settings)
    sub: str = claims["sub"]
    return sub


def _verify_access_token(
    token: str, jwks_client: jwt.PyJWKClient, settings: Settings
) -> dict[str, Any]:
    """The token's claims, once its signature, issuer, expiry and app client pass."""
    try:
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            # Only RS256, so a token cannot choose a weaker algorithm.
            algorithms=["RS256"],
            issuer=settings.cognito_issuer,
            options={"require": ["exp", "iss", "sub", "token_use", "client_id"]},
        )
    except jwt.PyJWKClientConnectionError as error:
        # Cognito did not answer: that is the API's problem, not the token's.
        logger.warning("Could not fetch the Cognito JWKS: %s", error)
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE) from error
    except jwt.PyJWTError as error:
        raise _unauthorized() from error

    # It must be an access token (an ID token is signed by the same keys) and from
    # this app's client. Cognito access tokens have no aud; client_id names the client.
    if (claims["token_use"], claims["client_id"]) != ("access", settings.cognito_client_id):
        raise _unauthorized()
    return claims


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )
