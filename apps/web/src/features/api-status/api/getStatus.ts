import { getJson } from "../../../core/client";

export type Status = {
  status: "ok";
  database: "ok";
  pgvector: string;
};

export function getStatus(): Promise<Status> {
  return getJson<Status>("/api/status");
}
