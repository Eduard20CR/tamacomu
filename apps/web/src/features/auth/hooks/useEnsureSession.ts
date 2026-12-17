import { useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";
import { useSignIn } from "./useSignIn";

// Makes sure there is a session, and says whether there is one yet. The library
// renews tokens only before they expire, so a session whose access token
// expired while the game was closed is renewed here with its refresh token.
// Only without one, or when Cognito refuses it, is the User sent to Managed
// Login, with `returnTo` in the sign-in state.
export function useEnsureSession(returnTo: string) {
  const auth = useAuth();
  const signIn = useSignIn();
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
        await signIn(returnTo);
      }
    })();
  }, [auth, signIn, refreshToken, returnTo]);

  return auth.isAuthenticated;
}
