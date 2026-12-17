import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { HttpError } from "../../../core/client";
import { useEnsureSession } from "../hooks/useEnsureSession";
import { useMe } from "../hooks/useMe";

export function RequireAuth() {
  const { pathname, search, hash } = useLocation();
  const session = useEnsureSession(`${pathname}${search}${hash}`);
  const me = useMe();
  const isTokenRefused =
    me.error instanceof HttpError && me.error.status === 401;
  const { logIn } = session;

  // The API refused the token, so a silent renewal would not help: the User
  // logs in again straight away.
  useEffect(() => {
    if (isTokenRefused) {
      void logIn();
    }
  }, [isTokenRefused, logIn]);

  const hasFailed = session.loginFailed || (me.isError && !isTokenRefused);
  if (hasFailed) {
    return <p role="alert">The game could not load your account.</p>;
  }
  if (!session.hasSession || !me.isSuccess) {
    return <p role="status">Loading…</p>;
  }
  return <Outlet />;
}
