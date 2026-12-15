from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from app.core.database import SessionDep
from app.health.repository import HealthRepository
from app.health.schemas import HealthError, HealthOk
from app.health.service import HealthService

router = APIRouter()


def get_health_repository(session: SessionDep) -> HealthRepository:
    return HealthRepository(session)


def get_health_service(
    repository: Annotated[HealthRepository, Depends(get_health_repository)],
) -> HealthService:
    return HealthService(repository)


@router.get(
    "/health",
    response_model=HealthOk,
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"model": HealthError}},
)
async def health(
    service: Annotated[HealthService, Depends(get_health_service)],
) -> HealthOk | JSONResponse:
    result = await service.check()
    if isinstance(result, HealthError):
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content=result.model_dump()
        )
    return result
