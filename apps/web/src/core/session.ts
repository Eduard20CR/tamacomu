import { userManager } from "./auth";

// The access token to send to the API, or null without a session. A token that
// expired while the game was closed is renewed with the refresh token first.
export async function getAccessToken(): Promise<string | null> {
  const user = await userManager.getUser();
  if (user && !user.expired) {
    return user.access_token;
  }
  if (!user?.refresh_token) {
    return null;
  }
  const renewedUser = await userManager.signinSilent().catch(() => null);
  return renewedUser?.access_token ?? null;
}

// Opens Managed Login, which returns the User to `returnTo`. While the browser
// leaves the page the promise does not settle; it rejects if the login cannot
// start.
export async function goToLogin(returnTo: string): Promise<void> {
  await userManager.signinRedirect({ state: returnTo });
}
