import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { resetAuth } from "./fakeAuth";
import { games } from "./fakePhaser";
import { resetSession } from "./fakeSession";
import { server } from "./server";

// Every page renders through App, which imports the Park's Phaser game.
vi.mock("phaser", () => import("./fakePhaser"));
// No test reaches Cognito: the session is the fake one in fakeAuth.ts.
vi.mock("react-oidc-context", async () => ({
  ...(await vi.importActual<typeof import("react-oidc-context")>(
    "react-oidc-context",
  )),
  ...(await import("./fakeAuth")),
}));
// No test reaches Cognito through core/session.ts either.
vi.mock("../src/core/session", () => import("./fakeSession"));

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});
beforeEach(() => {
  games.length = 0;
  resetAuth();
  resetSession();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});
