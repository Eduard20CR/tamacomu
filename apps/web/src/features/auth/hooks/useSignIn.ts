import { useCallback } from "react";
import { useAuth } from "react-oidc-context";

// Opens Managed Login's login page. `returnTo` is the page the User comes back
// to after /auth/callback; without one, the User lands on /app.
export function useSignIn() {
  const auth = useAuth();
  return useCallback(
    (returnTo?: string) =>
      auth.signinRedirect(returnTo ? { state: returnTo } : undefined),
    [auth],
  );
}
