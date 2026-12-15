from app.health.repository import DatabaseUnreachableError, HealthRepository
from app.health.schemas import HealthError, HealthOk


class HealthService:
    def __init__(self, repository: HealthRepository) -> None:
        self._repository = repository

    def check(self) -> HealthOk | HealthError:
        try:
            version = self._repository.pgvector_version()
        except DatabaseUnreachableError:
            return HealthError()
        return HealthOk(pgvector=version)
