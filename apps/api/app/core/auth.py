import logging
from functools import lru_cache
from typing import Annotated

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
    """The `sub` of the Cognito access token in `Authorization: Bearer <token>`."""
    if credentials is None:
        raise _unauthorized()
    token = credentials.credentials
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
    # Cognito access tokens have no aud; client_id names the app client instead.
    if (claims["token_use"], claims["client_id"]) != ("access", settings.cognito_client_id):
        raise _unauthorized()
    sub: str = claims["sub"]
    return sub


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Not authenticated",
        headers={"WWW-Authenticate": "Bearer"},
    )
