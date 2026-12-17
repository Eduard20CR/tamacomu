import random
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.auth import get_cognito_sub
from app.core.database import get_session
from app.users.repository import UserRepository
from app.users.schemas import UserResponse
from app.users.service import UserService

router = APIRouter()


def get_user_repository(session: Annotated[Session, Depends(get_session)]) -> UserRepository:
    return UserRepository(session)


def get_user_service(
    repository: Annotated[UserRepository, Depends(get_user_repository)],
) -> UserService:
    return UserService(repository, random.SystemRandom())


@router.get("/me")
def read_me(
    cognito_sub: Annotated[str, Depends(get_cognito_sub)],
    service: Annotated[UserService, Depends(get_user_service)],
) -> UserResponse:
    """The User who calls, created the first time they call."""
    return service.get_or_create(cognito_sub)
