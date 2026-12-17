import random

from app.users.models import User
from app.users.names import random_name
from app.users.repository import UserRepository
from app.users.schemas import UserResponse


class UserService:
    def __init__(self, repository: UserRepository, rng: random.Random) -> None:
        self._repository = repository
        self._rng = rng

    def get_or_create(self, cognito_sub: str) -> UserResponse:
        """The User with that cognito_sub, created with a random name the first time."""
        user = self._repository.find_by_cognito_sub(cognito_sub)
        if user is None:
            # Two first calls may race: the one that loses inserts nothing and reads the
            # winner's User, so an existing name never changes.
            self._repository.insert_if_missing(cognito_sub, random_name(self._rng))
            user = self._repository.find_by_cognito_sub(cognito_sub)
        if user is None:
            raise UserNotSavedError(cognito_sub)
        return _response(user)


class UserNotSavedError(Exception):
    """The User was inserted but cannot be read back."""


def _response(user: User) -> UserResponse:
    return UserResponse(id=user.id, name=user.name)
