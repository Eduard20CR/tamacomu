from typing import Literal

from pydantic import BaseModel


class HealthOk(BaseModel):
    status: Literal["ok"] = "ok"
    database: Literal["ok"] = "ok"
    pgvector: str | None


class HealthError(BaseModel):
    status: Literal["error"] = "error"
    database: Literal["unreachable"] = "unreachable"
