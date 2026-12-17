import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { games } from "../../../../test/fakePhaser";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/");
});

describe("the Home page", () => {
  it("shows the game's name and a link to the Park", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Tamagumi" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the Park" })).toHaveAttribute(
      "href",
      "/app",
    );
  });

  it("does not start the Park game", () => {
    render(<App />);

    expect(games).toHaveLength(0);
  });
});
