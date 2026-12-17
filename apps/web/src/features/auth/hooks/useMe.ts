import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";
import { HttpError } from "../../../core/client";
import { getMe } from "../api/getMe";

export function useMe() {
  const auth = useAuth();
  const accessToken = auth.user?.access_token;
  const cognitoSub = auth.user?.profile.sub;
  const hasValidSession = auth.isAuthenticated && Boolean(accessToken);

  return useQuery({
    queryKey: ["me", cognitoSub],
    queryFn: () => {
      if (!accessToken) {
        throw new Error("There is no access token to ask for the User with.");
      }
      return getMe(accessToken);
    },
    enabled: hasValidSession,
    // The User does not change while the game is open, so it is not asked for
    // again when the User returns to the tab.
    staleTime: Infinity,
    retry: retryUnlessApiRejectedAccessToken,
  });
}

// A 401 means the API does not accept the token: asking again will not change
// that.
function retryUnlessApiRejectedAccessToken(failureCount: number, error: Error) {
  const apiRejectedAccessToken =
    error instanceof HttpError && error.status === 401;
  return !apiRejectedAccessToken && failureCount < 3;
}
