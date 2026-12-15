from app.health.repository import DatabaseUnreachableError, HealthRepository
from app.health.schemas import HealthError, HealthOk


class HealthService:
    def __init__(self, repository: HealthRepository) -> None:
        self._repository = repository

    async def check(self) -> HealthOk | HealthError:
        try:
            version = await self._repository.pgvector_version()
        except DatabaseUnreachableError:
            return HealthError()
        return HealthOk(pgvector=version)
