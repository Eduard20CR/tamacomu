import { useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";

// The library renews tokens only before they expire, so a session whose access
// token expired while the game was closed is renewed here with its refresh
// token. Only when that is not possible is the User sent to Managed Login.
export function useEnsureSession(pageToReturnTo: string) {
  const auth = useAuth();
  const refreshToken = auth.user?.refresh_token;
  const alreadyTriedToRecoverSessionRef = useRef(false);
  // The library never rejects: it keeps the failure in `auth.error`. A failed
  // silent renewal is not checked, because the login still follows it.
  const couldNotOpenLogin = auth.error?.source === "signinRedirect";

  const goToLogin = () => auth.signinRedirect({ state: pageToReturnTo });

  useEffect(() => {
    if (auth.isAuthenticated) {
      // A later expiry gets its own renewal.
      alreadyTriedToRecoverSessionRef.current = false;
      return;
    }

    const authLibraryIsBusy = auth.isLoading || Boolean(auth.activeNavigator);
    if (authLibraryIsBusy || alreadyTriedToRecoverSessionRef.current) {
      return;
    }
    alreadyTriedToRecoverSessionRef.current = true;

    async function renewSessionOrGoToLogin() {
      const renewedUser = refreshToken ? await auth.signinSilent() : null;
      if (!renewedUser) {
        await auth.signinRedirect({ state: pageToReturnTo });
      }
    }
    void renewSessionOrGoToLogin();
  }, [auth, refreshToken, pageToReturnTo]);

  return { hasSession: auth.isAuthenticated, couldNotOpenLogin, goToLogin };
}
