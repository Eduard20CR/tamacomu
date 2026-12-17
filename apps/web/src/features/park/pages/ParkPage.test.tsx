import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { logIn } from "../../../../test/fakeAuth";
import { games } from "../../../../test/fakePhaser";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/app");
  logIn();
});

describe("the Park page", () => {
  it("mounts the Park game in the page and stops it when the page goes away", async () => {
    const { unmount } = render(<App />);

    await waitFor(() => {
      expect(games).toHaveLength(1);
    });
    const game = games.at(-1);
    expect(game).toBeDefined();
    expect(game?.config.parent).toBeInstanceOf(HTMLElement);
    expect(document.body).toContainElement(game?.config.parent ?? null);
    expect(game?.config.scene).toMatchObject({ config: { key: "Park" } });

    unmount();

    expect(game?.destroyed).toBe(true);
  });

  it("does not show the API status", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Tamagumi" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Checking the API|API ok|API error/),
    ).not.toBeInTheDocument();
  });
});
