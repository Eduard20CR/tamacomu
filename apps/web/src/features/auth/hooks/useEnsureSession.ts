import { useCallback, useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";

// The library renews tokens only before they expire, so a session whose access
// token expired while the game was closed is renewed here with its refresh
// token. Only when that is not possible is the User sent to Managed Login.
export function useEnsureSession(returnTo: string) {
  const auth = useAuth();
  const hasTriedRenewalRef = useRef(false);
  const refreshToken = auth.user?.refresh_token;
  // The library never rejects: it keeps the failure in `auth.error`. A failed
  // silent renewal is not checked, because the login still follows it.
  const loginFailed = auth.error?.source === "signinRedirect";

  const logIn = useCallback(
    () => auth.signinRedirect({ state: returnTo }),
    [auth, returnTo],
  );

  useEffect(() => {
    if (auth.isAuthenticated) {
      // A later expiry gets its own renewal.
      hasTriedRenewalRef.current = false;
      return;
    }
    if (auth.isLoading || auth.activeNavigator || hasTriedRenewalRef.current) {
      return;
    }
    hasTriedRenewalRef.current = true;

    async function renewSessionOrLogIn() {
      const renewedUser = refreshToken ? await auth.signinSilent() : null;
      if (!renewedUser) {
        await logIn();
      }
    }
    void renewSessionOrLogIn();
  }, [auth, refreshToken, logIn]);

  return { hasSession: auth.isAuthenticated, loginFailed, logIn };
}
