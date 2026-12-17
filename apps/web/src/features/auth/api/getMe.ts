import { client, HttpError } from "../../../core/client";

// The API creates the User the first time they call.
export async function getMe() {
  const { data, response } = await client.GET("/api/me");
  if (!data) {
    throw new HttpError(response.status);
  }
  return data;
}
