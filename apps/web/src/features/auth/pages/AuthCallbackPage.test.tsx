import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { auth, logIn } from "../../../../test/fakeAuth";
import { App } from "../../../App";

const withCode = "/auth/callback?code=one-time-code&state=abc";

function openCallback(url: string) {
  window.history.pushState({}, "", url);
  return window.history.length;
}

function currentUrl() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

describe("/auth/callback", () => {
  it("returns to the page asked for and leaves no code in the history", async () => {
    const historyLength = openCallback(withCode);
    logIn({ state: "/app?tab=1#top" });

    render(<App />);

    await waitFor(() => {
      expect(currentUrl()).toBe("/app?tab=1#top");
    });
    expect(window.history.length).toBe(historyLength);
  });

  it.each([
    "//evil.example.com/app",
    "/\\evil.example.com",
    "https://evil.example.com",
    "app",
    42,
  ])(
    "goes to /app when the page asked for is %j, not an internal path",
    async (state) => {
      openCallback(withCode);
      logIn({ state });

      render(<App />);

      await waitFor(() => {
        expect(currentUrl()).toBe("/app");
      });
    },
  );

  it("goes to /app when no page was asked for", async () => {
    openCallback(withCode);
    logIn({});

    render(<App />);

    await waitFor(() => {
      expect(currentUrl()).toBe("/app");
    });
  });

  it("shows the error of a failed login and a link back to the Home", () => {
    openCallback("/auth/callback?error=access_denied&state=abc");
    auth.error = new Error("access_denied");

    render(<App />);

    expect(screen.getByRole("alert")).toHaveTextContent("access_denied");
    expect(
      screen.getByRole("link", { name: "Back to the Home" }),
    ).toHaveAttribute("href", "/");
  });

  it("waits while the login is being finished", () => {
    openCallback(withCode);
    auth.isLoading = true;

    render(<App />);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("without a code goes to /app with a session, not to an old page", async () => {
    openCallback("/auth/callback");
    logIn({ state: "/app?tab=1" });

    render(<App />);

    await waitFor(() => {
      expect(currentUrl()).toBe("/app");
    });
  });

  it("without a code and without a session shows the error and a link back to the Home", () => {
    openCallback("/auth/callback");

    render(<App />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "There is no login to finish.",
    );
    expect(
      screen.getByRole("link", { name: "Back to the Home" }),
    ).toHaveAttribute("href", "/");
  });
});
