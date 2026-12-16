import createClient from "openapi-fetch";
import type { paths } from "../api/schema";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`HTTP ${String(status)}`);
    this.status = status;
  }
}

// The only way the web calls the API. Its paths and types come from the API's
// OpenAPI schema, in api/schema.d.ts. Paths start with /api and go to the page's
// own origin: in development the Vite proxy sends them to the API. The origin is
// given in full because openapi-fetch builds a Request, and outside a browser
// (the tests) a Request needs an absolute URL. fetch is looked up on each call,
// not kept from when this module loads, so whatever replaces it later (MSW in the
// tests) is used.
export const client = createClient<paths>({
  baseUrl: window.location.origin,
  fetch: (request) => fetch(request),
});
