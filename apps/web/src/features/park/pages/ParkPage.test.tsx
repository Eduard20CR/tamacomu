import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../../test/server";
import { App } from "../../../core/App";

// Phaser cannot draw in jsdom, so the game runs on a fake Phaser.
vi.mock("phaser", () => {
  class Scene {}
  class Game {
    destroy() {}
  }
  const Phaser = { AUTO: 0, Game, Scene };
  return { ...Phaser, default: Phaser };
});

describe("the Park page", () => {
  it('shows "API ok" and the pgvector version when the API is healthy', async () => {
    server.use(
      http.get("/health", () =>
        HttpResponse.json({ status: "ok", database: "ok", pgvector: "0.8.1" }),
      ),
    );

    render(<App />);

    expect(await screen.findByText(/API ok/)).toBeInTheDocument();
    expect(screen.getByText(/pgvector 0\.8\.1/)).toBeInTheDocument();
  });
  it("shows an error when the API answers that it has no database", async () => {
    server.use(
      http.get("/health", () =>
        HttpResponse.json(
          { status: "error", database: "unreachable" },
          { status: 503 },
        ),
      ),
    );

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "API error: the database does not answer",
    );
    expect(screen.queryByText(/API ok/)).not.toBeInTheDocument();
  });

  it("shows an error when the API cannot be reached", async () => {
    server.use(http.get("/health", () => HttpResponse.error()));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "API error: the API does not answer",
    );
    expect(screen.queryByText(/API ok/)).not.toBeInTheDocument();
  });
});
