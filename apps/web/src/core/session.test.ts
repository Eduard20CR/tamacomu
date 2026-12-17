import { type IdTokenClaims, User } from "oidc-client-ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { userManager } from "./auth";

// setup.ts replaces this module with a fake for every other test.
const { getAccessToken, goToLogin } =
  await vi.importActual<typeof import("./session")>("./session");

const profile: IdTokenClaims = {
  sub: "cognito-sub",
  iss: "issuer",
  aud: "client",
  exp: 0,
  iat: 0,
};

function cognitoUser(accessToken: string, secondsToExpiry: number) {
  return new User({
    access_token: accessToken,
    refresh_token: "refresh",
    token_type: "Bearer",
    profile,
    expires_at: Math.floor(Date.now() / 1000) + secondsToExpiry,
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("getAccessToken", () => {
  it("gives the token of a session that has not expired", async () => {
    vi.spyOn(userManager, "getUser").mockResolvedValue(
      cognitoUser("valid", 3600),
    );
    const signinSilent = vi.spyOn(userManager, "signinSilent");

    expect(await getAccessToken()).toBe("valid");
    expect(signinSilent).not.toHaveBeenCalled();
  });

  it("renews an expired session with the refresh token", async () => {
    vi.spyOn(userManager, "getUser").mockResolvedValue(
      cognitoUser("expired", -60),
    );
    vi.spyOn(userManager, "signinSilent").mockResolvedValue(
      cognitoUser("renewed", 3600),
    );

    expect(await getAccessToken()).toBe("renewed");
  });

  it("gives null when the refresh token no longer works", async () => {
    vi.spyOn(userManager, "getUser").mockResolvedValue(
      cognitoUser("expired", -60),
    );
    vi.spyOn(userManager, "signinSilent").mockRejectedValue(
      new Error("invalid_grant"),
    );

    expect(await getAccessToken()).toBeNull();
  });

  it("gives null without a session, and does not try to renew it", async () => {
    vi.spyOn(userManager, "getUser").mockResolvedValue(null);
    const signinSilent = vi.spyOn(userManager, "signinSilent");

    expect(await getAccessToken()).toBeNull();
    expect(signinSilent).not.toHaveBeenCalled();
  });
});

describe("goToLogin", () => {
  it("opens the login with the page to return to", async () => {
    const signinRedirect = vi
      .spyOn(userManager, "signinRedirect")
      .mockResolvedValue();

    await goToLogin("/app?tab=1#top");

    expect(signinRedirect).toHaveBeenCalledWith({ state: "/app?tab=1#top" });
  });
});
