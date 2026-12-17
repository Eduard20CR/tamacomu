from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.users.models import User


class UserRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def find_by_cognito_sub(self, cognito_sub: str) -> User | None:
        return self._session.scalars(
            select(User).where(User.cognito_sub == cognito_sub)
        ).one_or_none()

    def insert_if_missing(self, cognito_sub: str, name: str) -> None:
        """Inserts the User, or does nothing if a User with that cognito_sub exists."""
        self._session.execute(
            insert(User)
            .values(cognito_sub=cognito_sub, name=name)
            .on_conflict_do_nothing(index_elements=[User.cognito_sub])
        )
        self._session.commit()
