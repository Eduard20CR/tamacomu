import { UserManager } from "oidc-client-ts";
import { useCallback } from "react";
import { cognitoDomain, oidcConfig } from "../../../core/auth";

// Opens Managed Login's sign-up page directly. Cognito's /signup takes the same
// parameters as /oauth2/authorize, so a UserManager that only points its
// authorization endpoint there sends the same state and PKCE challenge as a
// login. It keeps them in localStorage, the default store both UserManagers
// share, so the AuthProvider finishes the sign-up on /auth/callback like any
// login, and the User lands on /app.
export function useSignUp() {
  return useCallback(
    () =>
      new UserManager({
        ...oidcConfig,
        metadataSeed: {
          ...oidcConfig.metadataSeed,
          authorization_endpoint: `${cognitoDomain}/signup`,
        },
      }).signinRedirect(),
    [],
  );
}
