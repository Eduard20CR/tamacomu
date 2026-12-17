import {
  UserManager,
  type UserManagerSettings,
  WebStorageStateStore,
} from "oidc-client-ts";

// Fails at startup with a clear message, instead of a confusing login error
// later.
function requireSetting(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to apps/web/.env (see apps/web/.env.example).`,
    );
  }
  return value;
}

const authority = requireSetting(
  "VITE_COGNITO_AUTHORITY",
  import.meta.env.VITE_COGNITO_AUTHORITY,
);
export const cognitoClientId = requireSetting(
  "VITE_COGNITO_CLIENT_ID",
  import.meta.env.VITE_COGNITO_CLIENT_ID,
);
export const cognitoDomain = requireSetting(
  "VITE_COGNITO_DOMAIN",
  import.meta.env.VITE_COGNITO_DOMAIN,
);

// Cognito's Managed Login with the authorization code flow and PKCE
// (oidc-client-ts always uses PKCE with the code flow).
export const oidcConfig = {
  authority,
  client_id: cognitoClientId,
  redirect_uri: `${window.location.origin}/auth/callback`,
  response_type: "code",
  scope: "openid email profile",
  // localStorage, not the per-tab sessionStorage default: the session survives
  // new tabs and browser restarts.
  userStore: new WebStorageStateStore({ store: window.localStorage }),
  // Cognito does not publish its logout URL, so the library is told where it is.
  metadataSeed: { end_session_endpoint: `${cognitoDomain}/logout` },
} satisfies UserManagerSettings;

// The one session of the app: AuthProvider and core/session.ts both use it.
export const userManager = new UserManager(oidcConfig);
