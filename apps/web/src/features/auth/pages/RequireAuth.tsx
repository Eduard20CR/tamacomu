import { Outlet } from "react-router";
import { useMe } from "../hooks/useMe";

// The layout route of /app: it draws the page once the API knows the User.
// Without a session the API answers 401 and core/client.ts opens the login, so
// this guard only waits for the User or shows that it could not load them.
export function RequireAuth() {
  const me = useMe();

  if (me.isError) {
    return <p role="alert">The game could not load your account.</p>;
  }
  if (!me.isSuccess) {
    return <p role="status">Loading…</p>;
  }
  return <Outlet />;
}
