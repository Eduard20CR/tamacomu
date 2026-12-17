import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { auth, logIn } from "../../../../test/fakeAuth";
import { games } from "../../../../test/fakePhaser";
import { App } from "../../../App";

// The sign-up runs through its own oidc-client-ts UserManager, recorded here.
const signUp = vi.hoisted(() => ({
  settings: [] as unknown[],
  signinRedirect: vi.fn(() => Promise.resolve()),
}));
vi.mock("oidc-client-ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("oidc-client-ts")>()),
  UserManager: class {
    constructor(settings: unknown) {
      signUp.settings.push(settings);
    }
    signinRedirect = signUp.signinRedirect;
  },
}));

beforeEach(() => {
  window.history.pushState({}, "", "/");
  signUp.settings.length = 0;
  signUp.signinRedirect.mockClear();
});

describe("the Home page", () => {
  it("shows the game's name", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Tamagumi" }),
    ).toBeInTheDocument();
  });

  it('shows "Log in" and "Sign up" without a session, not the Park', () => {
    render(<App />);

    expect(screen.getByRole("button", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign up" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Open the Park" }),
    ).not.toBeInTheDocument();
  });

  it('shows "Open the Park" with a session, not "Log in" or "Sign up"', () => {
    logIn();

    render(<App />);

    expect(screen.getByRole("link", { name: "Open the Park" })).toHaveAttribute(
      "href",
      "/app",
    );
    expect(
      screen.queryByRole("button", { name: "Log in" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Sign up" }),
    ).not.toBeInTheDocument();
  });

  it('"Log in" opens Managed Login\'s login page', () => {
    render(<App />);

    screen.getByRole("button", { name: "Log in" }).click();

    expect(auth.signinRedirect).toHaveBeenCalledOnce();
    expect(signUp.signinRedirect).not.toHaveBeenCalled();
  });

  it('"Sign up" opens Managed Login\'s sign-up page through oidc-client-ts', () => {
    render(<App />);

    screen.getByRole("button", { name: "Sign up" }).click();

    expect(signUp.settings).toEqual([
      expect.objectContaining({
        authority: "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_TEST",
        client_id: "test-client-id",
        redirect_uri: `${window.location.origin}/auth/callback`,
        response_type: "code",
        scope: "openid email profile",
        metadataSeed: expect.objectContaining({
          authorization_endpoint:
            "https://tamagumi-test.auth.example.com/signup",
        }) as unknown,
      }),
    ]);
    expect(signUp.signinRedirect).toHaveBeenCalledOnce();
    expect(auth.signinRedirect).not.toHaveBeenCalled();
  });

  it("does not start the Park game", () => {
    render(<App />);

    expect(games).toHaveLength(0);
  });
});
