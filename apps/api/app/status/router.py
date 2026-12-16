from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.status.repository import StatusRepository
from app.status.schemas import StatusError, StatusOk
from app.status.service import StatusService

router = APIRouter()


def get_status_repository(session: Annotated[Session, Depends(get_session)]) -> StatusRepository:
    return StatusRepository(session)


def get_status_service(
    repository: Annotated[StatusRepository, Depends(get_status_repository)],
) -> StatusService:
    return StatusService(repository)


@router.get(
    "/status",
    response_model=StatusOk | StatusError,
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"model": StatusError}},
)
def read_status(
    service: Annotated[StatusService, Depends(get_status_service)],
    response: Response,
) -> StatusOk | StatusError:
    result = service.check()
    if isinstance(result, StatusError):
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return result
