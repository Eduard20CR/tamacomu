import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";
import { HttpError } from "../../../core/client";
import { getMe } from "../api/getMe";

export function useMe() {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;
  const cognitoSub = auth.user?.profile.sub;

  return useQuery({
    queryKey: ["me", cognitoSub],
    queryFn: () => {
      if (!accessToken) {
        throw new Error("There is no access token to ask for the User with.");
      }
      return getMe(accessToken);
    },
    enabled: auth.isAuthenticated && Boolean(accessToken),
    // The User does not change while the game is open, so it is not asked for
    // again when the User returns to the tab.
    staleTime: Infinity,
    retry: shouldRetry,
  });
}

// A 401 means the API does not accept the token: asking again will not change
// that.
function shouldRetry(failureCount: number, error: Error) {
  const isTokenRefused = error instanceof HttpError && error.status === 401;
  return !isTokenRefused && failureCount < 3;
}
