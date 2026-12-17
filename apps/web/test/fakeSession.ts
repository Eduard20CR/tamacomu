// The tests never reach Cognito, so `setup.ts` replaces core/session.ts with
// these fakes. By default the User has a session whose access token is
// "access-token", and going to the login never settles, like a browser that is
// leaving the page. Each test changes what it needs.
import { vi } from "vitest";

export const getAccessToken = vi.fn<() => Promise<string | null>>();
export const goToLogin = vi.fn<(returnTo: string) => Promise<void>>();

export function resetSession() {
  getAccessToken.mockReset().mockResolvedValue("access-token");
  goToLogin.mockReset().mockReturnValue(new Promise(() => {}));
}
