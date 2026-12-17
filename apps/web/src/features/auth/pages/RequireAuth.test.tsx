import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { auth, cognito, loggedInUser, logIn } from "../../../../test/fakeAuth";
import { games } from "../../../../test/fakePhaser";
import { me, server } from "../../../../test/server";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/app?tab=1#top");
});
afterEach(() => {
  vi.useRealTimers();
});

describe("the pages under /app", () => {
  it("show the Park with a session", async () => {
    logIn();

    render(<App />);

    await waitFor(() => {
      expect(games).toHaveLength(1);
    });
    expect(auth.signinRedirect).not.toHaveBeenCalled();
  });

  it("ask the API for the User with the access token, then show the Park", async () => {
    logIn({ access_token: "the-access-token" });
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
  });

  it("do not ask for the User again when the User returns to the tab", async () => {
    logIn();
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

  it("start the login straight away when the API refuses the access token", async () => {
    logIn();
    server.use(
      http.get("/api/me", () =>
        HttpResponse.json({ detail: "Not authenticated" }, { status: 401 }),
      ),
    );

    render(<App />);

    await waitFor(() => {
      expect(auth.signinRedirect).toHaveBeenCalledWith({
        state: "/app?tab=1#top",
      });
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(auth.signinRedirect).toHaveBeenCalledTimes(1);
    expect(auth.signinSilent).not.toHaveBeenCalled();
    expect(games).toHaveLength(0);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("show a message when /me keeps failing, after retrying it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    logIn();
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
    expect(auth.signinRedirect).not.toHaveBeenCalled();
  });

  it("without a session do not show the Park and start the login with the page asked for", async () => {
    render(<App />);

    await waitFor(() => {
      expect(auth.signinRedirect).toHaveBeenCalledWith({
        state: "/app?tab=1#top",
      });
    });
    expect(games).toHaveLength(0);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("without a session first renew it with the refresh token, then show the Park", async () => {
    auth.user = {
      ...loggedInUser,
      access_token: "expired",
      refresh_token: "refresh",
    };
    cognito.signinSilent.mockResolvedValue({
      ...loggedInUser,
      refresh_token: "new",
    });

    render(<App />);

    await waitFor(() => {
      expect(games).toHaveLength(1);
    });
    expect(auth.signinSilent).toHaveBeenCalledOnce();
    expect(auth.signinRedirect).not.toHaveBeenCalled();
  });

  it("while renewing an expired session do not ask for the User with the expired token", async () => {
    auth.user = {
      ...loggedInUser,
      access_token: "expired",
      refresh_token: "refresh",
    };
    cognito.signinSilent.mockReturnValue(new Promise(() => {}));
    let calls = 0;
    server.use(
      http.get("/api/me", () => {
        calls += 1;
        return HttpResponse.json(
          { detail: "Not authenticated" },
          { status: 401 },
        );
      }),
    );

    render(<App />);

    await waitFor(() => {
      expect(auth.signinSilent).toHaveBeenCalled();
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls).toBe(0);
    expect(auth.signinRedirect).not.toHaveBeenCalled();
    expect(games).toHaveLength(0);
  });

  it("start the login when the refresh token no longer works", async () => {
    auth.user = {
      ...loggedInUser,
      access_token: "expired",
      refresh_token: "revoked",
    };
    cognito.signinSilent.mockRejectedValue(new Error("invalid_grant"));

    render(<App />);

    await waitFor(() => {
      expect(auth.signinRedirect).toHaveBeenCalledWith({
        state: "/app?tab=1#top",
      });
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("show a message when the login cannot start without a session", async () => {
    cognito.signinRedirect.mockRejectedValue(new Error("network"));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The game could not load your account.",
    );
    expect(games).toHaveLength(0);
  });

  it("show a message when neither the renewal nor the login works", async () => {
    auth.user = { ...loggedInUser, access_token: "expired" };
    cognito.signinSilent.mockRejectedValue(new Error("invalid_grant"));
    cognito.signinRedirect.mockRejectedValue(new Error("network"));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The game could not load your account.",
    );
    expect(auth.signinSilent).toHaveBeenCalled();
    expect(games).toHaveLength(0);
  });

  it("show a message when the API refuses the access token and the login cannot start", async () => {
    logIn();
    cognito.signinRedirect.mockRejectedValue(new Error("network"));
    server.use(
      http.get("/api/me", () =>
        HttpResponse.json({ detail: "Not authenticated" }, { status: 401 }),
      ),
    );

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The game could not load your account.",
    );
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(auth.signinRedirect).toHaveBeenCalledTimes(1);
    expect(games).toHaveLength(0);
  });

  it("wait while the session is still loading", () => {
    auth.isLoading = true;

    render(<App />);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(auth.signinSilent).not.toHaveBeenCalled();
    expect(auth.signinRedirect).not.toHaveBeenCalled();
  });
});
