import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { auth, logIn } from "../../../../test/fakeAuth";
import { games } from "../../../../test/fakePhaser";
import { me, server } from "../../../../test/server";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/app?tab=1#top");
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
    logIn({ access_token: "the-access-token", refresh_token: "refresh" });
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
    expect(auth.signinRedirect).toHaveBeenCalledTimes(1);
    expect(auth.signinSilent).not.toHaveBeenCalled();
    expect(games).toHaveLength(0);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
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

  it("without a session first try to renew it with the refresh token", async () => {
    auth.user = { refresh_token: "refresh" };
    auth.signinSilent.mockResolvedValue({ refresh_token: "new" });

    render(<App />);

    await waitFor(() => {
      expect(auth.signinSilent).toHaveBeenCalled();
    });
    expect(auth.signinRedirect).not.toHaveBeenCalled();
    expect(games).toHaveLength(0);
  });

  it("start the login when the refresh token no longer works", async () => {
    auth.user = { refresh_token: "revoked" };
    auth.signinSilent.mockRejectedValue(new Error("invalid_grant"));

    render(<App />);

    await waitFor(() => {
      expect(auth.signinRedirect).toHaveBeenCalledWith({
        state: "/app?tab=1#top",
      });
    });
  });

  it("wait while the session is still loading", () => {
    auth.isLoading = true;

    render(<App />);

    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(auth.signinSilent).not.toHaveBeenCalled();
    expect(auth.signinRedirect).not.toHaveBeenCalled();
  });
});
