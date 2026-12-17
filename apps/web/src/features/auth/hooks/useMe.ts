import { useQuery } from "@tanstack/react-query";
import { getMe } from "../api/getMe";

// The logged-in User, kept in the cache for every page that needs it. Logging
// in or out always leaves the page, so the cache never holds another User.
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    // The User does not change while the game is open, so it is not asked for
    // again when the User returns to the tab.
    staleTime: Infinity,
  });
}
