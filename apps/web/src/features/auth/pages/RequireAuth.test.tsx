import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { games } from "../../../../test/fakePhaser";
import { getAccessToken, goToLogin } from "../../../../test/fakeSession";
import { me, server } from "../../../../test/server";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/app?tab=1#top");
});
afterEach(() => {
  vi.useRealTimers();
});

const unauthorized = () =>
  HttpResponse.json({ detail: "Not authenticated" }, { status: 401 });

describe("the pages under /app", () => {
  it("ask the API for the User with the access token, then show the Park", async () => {
    getAccessToken.mockResolvedValue("the-access-token");
    const authorizations: (string | null)[] = [];
    server.use(
      http.get("/api/me", ({ request }) => {
        authorizations.push(request.headers.get("Authorization"));
        return HttpResponse.json(me);
      }),
    );

    render(<App />);

    expect(games).toHaveLength(0);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    await waitFor(() => {
      expect(games).toHaveLength(1);
    });
    expect(authorizations).toEqual(["Bearer the-access-token"]);
    expect(goToLogin).not.toHaveBeenCalled();
  });

  it("do not ask for the User again when the User returns to the tab", async () => {
    let calls = 0;
    server.use(
      http.get("/api/me", () => {
        calls += 1;
        return HttpResponse.json(me);
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(games).toHaveLength(1);
    });
    window.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(calls).toBe(1);
  });

  it("without a session start the login with the page asked for", async () => {
    getAccessToken.mockResolvedValue(null);

    render(<App />);

    await waitFor(() => {
      expect(goToLogin).toHaveBeenCalledWith("/app?tab=1#top");
    });
    expect(goToLogin).toHaveBeenCalledOnce();
    expect(games).toHaveLength(0);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("start the login once when the API refuses the access token, and keep waiting while the browser leaves", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.use(http.get("/api/me", unauthorized));

    render(<App />);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(goToLogin).toHaveBeenCalledWith("/app?tab=1#top");
    expect(goToLogin).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(games).toHaveLength(0);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("show a message when /me keeps failing, after retrying it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let calls = 0;
    server.use(
      http.get("/api/me", () => {
        calls += 1;
        return HttpResponse.json({ detail: "boom" }, { status: 500 });
      }),
    );

    render(<App />);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The game could not load your account.",
    );
    expect(calls).toBeGreaterThan(1);
    expect(games).toHaveLength(0);
    expect(goToLogin).not.toHaveBeenCalled();
  });

  it("show a message when the login cannot start", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    getAccessToken.mockResolvedValue(null);
    goToLogin.mockRejectedValue(new Error("network"));

    render(<App />);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The game could not load your account.",
    );
    expect(games).toHaveLength(0);
  });
});
