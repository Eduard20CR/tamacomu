from collections.abc import Iterator
from functools import lru_cache
from typing import Any

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import get_settings


class Base(DeclarativeBase):
    """The declarative base of every model. Models only map tables that Liquibase created."""


@lru_cache
def get_engine() -> Engine:
    """The engine. The API reads and writes rows; Liquibase owns the schema."""
    connect_args: dict[str, Any] = {
        # Seconds to wait for the database to answer when connecting.
        "connect_timeout": 10,
        # Neon's pooler (PgBouncer, transaction mode) may move each transaction to another
        # server connection, so psycopg must not prepare statements.
        "prepare_threshold": None,
    }
    # NullPool: each request opens its own connection and closes it. Neon's pooler does
    # the pooling, and a frozen Lambda container never holds a stale connection.
    return create_engine(get_settings().database_url, poolclass=NullPool, connect_args=connect_args)


@lru_cache
def get_sessionmaker() -> sessionmaker[Session]:
    return sessionmaker(get_engine(), expire_on_commit=False)


def get_session() -> Iterator[Session]:
    with get_sessionmaker()() as session:
        yield session
