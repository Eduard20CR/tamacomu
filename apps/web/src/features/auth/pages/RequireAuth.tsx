import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { HttpError } from "../../../core/client";
import { useEnsureSession } from "../hooks/useEnsureSession";
import { useMe } from "../hooks/useMe";
import { useSignIn } from "../hooks/useSignIn";

// The layout route of /app. Its pages show only once there is a session and
// the API has answered GET /api/me, which creates the User on their first
// login.
export function RequireAuth() {
  const { pathname, search, hash } = useLocation();
  const returnTo = `${pathname}${search}${hash}`;
  const hasSession = useEnsureSession(returnTo);
  const me = useMe();
  const isRefused = me.error instanceof HttpError && me.error.status === 401;
  useSignInWhen(isRefused, returnTo);

  if (!hasSession || me.isPending || isRefused) {
    return <p role="status">Loading…</p>;
  }
  if (me.isError) {
    return <p role="alert">The game could not load your account.</p>;
  }
  return <Outlet />;
}

// When the API refuses the access token, the User logs in again straight away,
// with no silent renewal first.
function useSignInWhen(isRefused: boolean, returnTo: string) {
  const signIn = useSignIn();

  useEffect(() => {
    if (isRefused) {
      void signIn(returnTo);
    }
  }, [isRefused, signIn, returnTo]);
}
