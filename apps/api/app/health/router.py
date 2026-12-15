from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.health.repository import HealthRepository
from app.health.schemas import HealthError, HealthOk
from app.health.service import HealthService, PgvectorVersionReader

router = APIRouter()


def get_health_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> PgvectorVersionReader:
    return HealthRepository(session)


def get_health_service(
    repository: Annotated[PgvectorVersionReader, Depends(get_health_repository)],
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
