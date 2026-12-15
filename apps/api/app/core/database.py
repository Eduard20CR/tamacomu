import ssl
from collections.abc import AsyncIterator
from functools import lru_cache
from typing import Any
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


# The libpq `sslmode` values that require TLS. asyncpg checks a certificate only
# against a root.crt file, so these get an SSL context that checks the certificate
# and the hostname against the system's CAs instead.
_SSLMODES_THAT_REQUIRE_TLS = {"require", "verify-ca", "verify-full"}


def _asyncpg_connection(database_url: str) -> tuple[URL, dict[str, Any]]:
    """The libpq URL as asyncpg takes it, and the `ssl` argument for asyncpg, if any.

    Neon's connection strings carry `sslmode=require&channel_binding=require`.
    asyncpg does not know `channel_binding`, so it is dropped. Channel binding was
    what proved the server's identity, so TLS checks it instead: the server's
    certificate must be signed by a CA the system trusts and match the hostname.
    Neon's certificates are publicly trusted. Any other `sslmode` (local Postgres:
    none, `disable` or `prefer`) is passed to asyncpg as it is.
    """
    url = make_url(database_url).set(drivername="postgresql+asyncpg")
    query = dict(url.query)
    query.pop("channel_binding", None)
    sslmode = query.pop("sslmode", None)
    url = url.set(query=query)
    if sslmode is None:
        return url, {}
    if sslmode in _SSLMODES_THAT_REQUIRE_TLS:
        return url, {"ssl": ssl.create_default_context()}
    return url, {"ssl": sslmode}


@lru_cache
def get_engine() -> AsyncEngine:
    """The one async engine. The API reads and writes rows; Liquibase owns the schema."""
    settings = get_settings()
    url, tls = _asyncpg_connection(settings.database_url)
    return create_async_engine(
        url,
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
            **tls,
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
