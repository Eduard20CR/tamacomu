import { client, HttpError } from "../../../core/client";

// The logged-in User. The API creates them the first time they call.
export async function getMe(accessToken: string) {
  const { data, response } = await client.GET("/api/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!data) {
    throw new HttpError(response.status);
  }
  return data;
}
