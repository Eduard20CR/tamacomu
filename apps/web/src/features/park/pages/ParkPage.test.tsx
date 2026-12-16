import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../../App";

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
  window.history.pushState({}, "", "/");
});

describe("the Park page", () => {
  it("mounts the Park game in the page and stops it when the page goes away", () => {
    const { unmount } = render(<App />);

    const game = games.at(-1);
    expect(game).toBeDefined();
    expect(game?.config.parent).toBeInstanceOf(HTMLElement);
    expect(document.body).toContainElement(game?.config.parent ?? null);
    expect(game?.config.scene).toMatchObject({ config: { key: "Park" } });

    unmount();

    expect(game?.destroyed).toBe(true);
  });

  it("does not show the API status", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Tamagumi" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/API/)).not.toBeInTheDocument();
  });
});
