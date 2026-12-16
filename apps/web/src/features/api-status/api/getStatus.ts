import { client, HttpError } from "../../../core/client";

export async function getStatus() {
  const { data, response } = await client.GET("/api/status");
  // The schema allows the error body in a 200 too: only "ok" counts as ok.
  if (!response.ok || data?.status !== "ok") {
    throw new HttpError(response.status);
  }
  return data;
}
