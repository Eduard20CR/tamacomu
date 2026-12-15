from typing import Protocol

from app.health.repository import DatabaseUnreachableError
from app.health.schemas import HealthError, HealthOk


class PgvectorVersionReader(Protocol):
    async def pgvector_version(self) -> str | None: ...


class HealthService:
    def __init__(self, repository: PgvectorVersionReader) -> None:
        self._repository = repository

    async def check(self) -> HealthOk | HealthError:
        try:
            version = await self._repository.pgvector_version()
        except DatabaseUnreachableError:
            return HealthError()
        return HealthOk(pgvector=version)
