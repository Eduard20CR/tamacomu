import ssl
from collections.abc import AsyncIterator
from functools import lru_cache
from typing import Annotated, Any

from fastapi import Depends
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

from app.core.config import get_settings


@lru_cache
def get_engine() -> AsyncEngine:
    """The async engine. The API reads and writes rows; Liquibase owns the schema."""
    settings = get_settings()
    connect_args: dict[str, Any] = {
        # Seconds to wait for the database to answer when connecting.
        "timeout": 10,
        # Neon's pooler (PgBouncer, transaction mode) may move each transaction to another
        # server connection, so no prepared statement may outlive its transaction:
        # asyncpg keeps none and leaves them unnamed...
        "statement_cache_size": 0,
        # ...and SQLAlchemy keeps none either.
        "prepared_statement_cache_size": 0,
    }
    if settings.database_ssl:
        # TLS that checks the certificate and hostname against the system's CAs.
        connect_args["ssl"] = ssl.create_default_context()
    # NullPool: each request opens its own connection and closes it. Neon's pooler does
    # the pooling, and a frozen Lambda container never holds a stale connection.
    return create_async_engine(settings.database_url, poolclass=NullPool, connect_args=connect_args)


@lru_cache
def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(get_engine(), expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with get_sessionmaker()() as session:
        yield session


SessionDep = Annotated[AsyncSession, Depends(get_session)]
