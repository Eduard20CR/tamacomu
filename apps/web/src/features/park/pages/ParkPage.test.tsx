import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../../test/server";
import { App } from "../../../core/App";

type FakeGame = {
  config: { parent?: HTMLElement; scene?: unknown };
  destroyed: boolean;
};

// Phaser cannot draw in jsdom, so the game runs on a fake Phaser that
// records each Game it is asked to create.
const games = vi.hoisted((): FakeGame[] => []);

vi.mock("phaser", () => {
  class Scene {
    readonly config: unknown;
    constructor(config?: unknown) {
      this.config = config;
    }
  }
  class Game {
    readonly config: FakeGame["config"];
    destroyed = false;
    constructor(config: FakeGame["config"]) {
      this.config = config;
      games.push(this);
    }
    destroy() {
      this.destroyed = true;
    }
  }
  const Phaser = { AUTO: 0, Game, Scene };
  return { ...Phaser, default: Phaser };
});

beforeEach(() => {
  games.length = 0;
});

function answerHealthy() {
  server.use(
    http.get("/health", () =>
      HttpResponse.json({ status: "ok", database: "ok", pgvector: "0.8.1" }),
    ),
  );
}

describe("the Park page", () => {
  it('shows "API ok" and the pgvector version when the API is healthy', async () => {
    answerHealthy();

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
  it("mounts the Park game in the page and stops it when the page goes away", async () => {
    answerHealthy();

    const { unmount } = render(<App />);

    await screen.findByText(/API ok/);
    const game = games.at(-1);
    expect(game).toBeDefined();
    expect(game?.config.parent).toBeInstanceOf(HTMLElement);
    expect(document.body).toContainElement(game?.config.parent ?? null);
    expect(game?.config.scene).toMatchObject({ config: { key: "Park" } });

    unmount();

    expect(game?.destroyed).toBe(true);
  });
});
