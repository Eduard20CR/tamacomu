import { getJson } from "../../../core/http";

export type Health = {
  status: "ok";
  database: "ok";
  pgvector: string;
};

export function getHealth(): Promise<Health> {
  return getJson<Health>("/health");
}
