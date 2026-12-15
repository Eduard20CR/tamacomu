from collections.abc import AsyncIterator
from functools import lru_cache
from uuid import uuid4

from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import get_settings

# Neon closes idle connections, and a Lambda container can sit frozen for minutes.
# A connection older than this is replaced instead of reused.
POOL_RECYCLE_SECONDS = 300
# How long a request waits for a free connection from the pool.
POOL_TIMEOUT_SECONDS = 10


def _asyncpg_url(database_url: str) -> URL:
    """The libpq URL as asyncpg takes it.

    Neon's connection strings carry `sslmode` and `channel_binding`. asyncpg reads
    SSL from `ssl` and does not know `channel_binding`, so it would fail to connect.
    """
    url = make_url(database_url).set(drivername="postgresql+asyncpg")
    query = dict(url.query)
    query.pop("channel_binding", None)
    if "sslmode" in query:
        query["ssl"] = query.pop("sslmode")
    return url.set(query=query)


@lru_cache
def get_engine() -> AsyncEngine:
    """The one async engine. The API reads and writes rows; Liquibase owns the schema."""
    settings = get_settings()
    return create_async_engine(
        _asyncpg_url(settings.database_url),
        pool_size=settings.database_pool_size,
        max_overflow=settings.database_max_overflow,
        pool_timeout=POOL_TIMEOUT_SECONDS,
        pool_recycle=POOL_RECYCLE_SECONDS,
        pool_pre_ping=True,
        connect_args={
            "timeout": settings.database_connect_timeout_seconds,
            # Neon's pooled endpoint is PgBouncer in transaction mode: one session can
            # land on a different server connection on each transaction. Prepared
            # statements are not cached, and each gets a unique name so two sessions
            # never clash on one server connection.
            "statement_cache_size": 0,
            "prepared_statement_cache_size": 0,
            "prepared_statement_name_func": lambda: f"__asyncpg_{uuid4()}__",
        },
    )


@lru_cache
def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(get_engine(), expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with get_sessionmaker()() as session:
        yield session


async def dispose_engine() -> None:
    if get_engine.cache_info().currsize:
        await get_engine().dispose()
