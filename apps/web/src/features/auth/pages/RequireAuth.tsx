import { useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";
import { Outlet, useLocation } from "react-router";
import { useSignIn } from "../hooks/useSignIn";

// The layout route of /app. The library renews tokens only before they expire,
// so a session whose access token expired while the game was closed is renewed
// here with its refresh token. Only without one, or when Cognito refuses it, is
// the User sent to Managed Login, with the page asked for in the sign-in state.
export function RequireAuth() {
  const auth = useAuth();
  const signIn = useSignIn();
  const { pathname, search, hash } = useLocation();
  const hasStartedRef = useRef(false);
  const refreshToken = auth.user?.refresh_token;

  useEffect(() => {
    if (auth.isAuthenticated) {
      // A later expiry gets its own renewal.
      hasStartedRef.current = false;
      return;
    }
    if (auth.isLoading || auth.activeNavigator || hasStartedRef.current) {
      return;
    }
    hasStartedRef.current = true;

    void (async () => {
      const renewed = refreshToken
        ? await auth.signinSilent().catch(() => null)
        : null;
      if (!renewed) {
        await signIn(`${pathname}${search}${hash}`);
      }
    })();
  }, [auth, signIn, refreshToken, pathname, search, hash]);

  if (auth.isAuthenticated) {
    return <Outlet />;
  }
  return <p role="status">Loading…</p>;
}
