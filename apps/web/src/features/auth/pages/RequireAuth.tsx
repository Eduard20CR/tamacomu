import { Outlet, useLocation } from "react-router";
import { useEnsureSession } from "../hooks/useEnsureSession";
import { useMe } from "../hooks/useMe";

// The layout route of /app. Its pages show only once there is a session and
// the API has answered GET /api/me, which creates the User on their first
// login.
export function RequireAuth() {
  const { pathname, search, hash } = useLocation();
  const hasSession = useEnsureSession(`${pathname}${search}${hash}`);
  const me = useMe();

  if (!hasSession || me.isPending) {
    return <p role="status">Loading…</p>;
  }
  if (me.isError) {
    return <p role="alert">The game could not load your account.</p>;
  }
  return <Outlet />;
}
