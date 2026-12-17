import { useEffect, useRef } from "react";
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
  const hasStartedLoginRef = useRef(false);

  // The API refused the token, so a silent renewal would not help: the User
  // logs in again straight away. Only once, because `logIn` changes with every
  // change of the session, and starting the login changes the session.
  useEffect(() => {
    if (isTokenRefused && !hasStartedLoginRef.current) {
      hasStartedLoginRef.current = true;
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
