import { useQuery } from "@tanstack/react-query";
import { useAuth } from "react-oidc-context";
import { HttpError } from "../../../core/client";
import { getMe } from "../api/getMe";

// The logged-in User, from GET /api/me, asked for only with a session. It stays
// in the cache for every page that needs it: it is not asked for again when the
// User returns to the tab. A 401 is not retried: the API does not accept the
// token, and asking again will not change that.
export function useMe() {
  const accessToken = useAuth().user?.access_token;

  return useQuery({
    queryKey: ["me"],
    queryFn: () => getMe(accessToken ?? ""),
    enabled: Boolean(accessToken),
    staleTime: Infinity,
    retry: (failureCount, error) =>
      !(error instanceof HttpError && error.status === 401) && failureCount < 3,
  });
}
