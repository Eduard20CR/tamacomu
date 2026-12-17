import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

export const me = { id: "0b6f1a52-4c1e-4d8e-9a3b-6f2d7c9e1a10", name: "Ada" };

// Like the API, /api/me answers the User with an access token and 401 without
// one. Each test sets the other answers it needs with `server.use(...)`.
export const server = setupServer(
  http.get("/api/me", ({ request }) =>
    request.headers.get("Authorization")
      ? HttpResponse.json(me)
      : HttpResponse.json({ detail: "Not authenticated" }, { status: 401 }),
  ),
);
