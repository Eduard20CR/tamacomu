import { getJson } from "../../../core/client";

export type Health = {
  status: "ok";
  database: "ok";
  pgvector: string;
};

export function getStatus(): Promise<Health> {
  return getJson<Health>("/api/health");
}
