from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession


class DatabaseUnreachableError(Exception):
    """The database did not answer."""


class HealthRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def pgvector_version(self) -> str | None:
        """The installed pgvector version, or None if the extension is not enabled."""
        try:
            result = await self._session.execute(
                text("SELECT extversion FROM pg_extension WHERE extname = 'vector'")
            )
        except (SQLAlchemyError, OSError) as error:
            raise DatabaseUnreachableError from error
        return result.scalar_one_or_none()
