from typing import Literal

from pydantic import BaseModel


class StatusOk(BaseModel):
    status: Literal["ok"] = "ok"
    database: Literal["ok"] = "ok"
    pgvector: str | None


class StatusError(BaseModel):
    status: Literal["error"] = "error"
    database: Literal["unreachable"] = "unreachable"
