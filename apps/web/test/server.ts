import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

// The logged-in User, as GET /api/me answers them.
export const me = { id: "0b6f1a52-4c1e-4d8e-9a3b-6f2d7c9e1a10", name: "Ada" };

// By default the API knows the logged-in User. Each test sets the other answers
// it needs with `server.use(...)`.
export const server = setupServer(
  http.get("/api/me", () => HttpResponse.json(me)),
);
