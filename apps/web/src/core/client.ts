import createClient from "openapi-fetch";
import type { paths } from "../api/schema";
import { getAccessToken, goToLogin } from "./session";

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

// Every request carries the session's access token, and a 401 from any endpoint
// sends the User to log in, returning to the page they are on. That request then
// waits while the browser leaves, so the page keeps showing that it is loading.
client.use({
  async onRequest({ request }) {
    const accessToken = await getAccessToken();
    if (accessToken) {
      request.headers.set("Authorization", `Bearer ${accessToken}`);
    }
    return request;
  },
  async onResponse({ response }) {
    if (response.status === 401) {
      const { pathname, search, hash } = window.location;
      await goToLogin(`${pathname}${search}${hash}`);
    }
    return response;
  },
});
