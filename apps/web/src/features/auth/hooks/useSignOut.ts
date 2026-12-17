import { useAuth } from "react-oidc-context";
import { cognitoClientId } from "../../../core/auth";

// Clears the session and opens Cognito's /logout, which ends the session in
// Cognito too and sends the browser back to the Home.
export function useSignOut() {
  const auth = useAuth();
  return () =>
    auth.signoutRedirect({
      // Cognito asks for these two names, not the standard OIDC ones.
      extraQueryParams: {
        client_id: cognitoClientId,
        logout_uri: `${window.location.origin}/`,
      },
    });
}
