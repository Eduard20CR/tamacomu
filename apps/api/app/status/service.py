from app.status.repository import DatabaseUnreachableError, StatusRepository
from app.status.schemas import StatusError, StatusOk


class StatusService:
    def __init__(self, repository: StatusRepository) -> None:
        self._repository = repository

    def check(self) -> StatusOk | StatusError:
        try:
            version = self._repository.pgvector_version()
        except DatabaseUnreachableError:
            return StatusError()
        return StatusOk(pgvector=version)
