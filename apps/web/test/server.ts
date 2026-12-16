import { setupServer } from "msw/node";

// Each test sets the answers it needs with `server.use(...)`.
export const server = setupServer();
