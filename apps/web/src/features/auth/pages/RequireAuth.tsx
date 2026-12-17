import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
import { HttpError } from "../../../core/client";
import { useEnsureSession } from "../hooks/useEnsureSession";
import { useMe } from "../hooks/useMe";

export function RequireAuth() {
  const { pathname, search, hash } = useLocation();
  const pageToReturnTo = `${pathname}${search}${hash}`;

  const { hasSession, couldNotOpenLogin, goToLogin } =
    useEnsureSession(pageToReturnTo);
  const userRequest = useMe();

  const apiRejectedAccessToken =
    userRequest.error instanceof HttpError && userRequest.error.status === 401;
  const apiFailedForAnotherReason =
    userRequest.isError && !apiRejectedAccessToken;
  const alreadySentToLoginAfterRejectionRef = useRef(false);

  // Renewing the session would not help: the API rejected the token, so the
  // User logs in again. Only once, because this effect runs again on every
  // render and going to the login renders this page again.
  useEffect(() => {
    if (
      apiRejectedAccessToken &&
      !alreadySentToLoginAfterRejectionRef.current
    ) {
      alreadySentToLoginAfterRejectionRef.current = true;
      void goToLogin();
    }
  }, [apiRejectedAccessToken, goToLogin]);

  if (couldNotOpenLogin || apiFailedForAnotherReason) {
    return <p role="alert">The game could not load your account.</p>;
  }

  const isWaitingForSessionOrUser = !hasSession || !userRequest.isSuccess;
  if (isWaitingForSessionOrUser) {
    return <p role="status">Loading…</p>;
  }

  return <Outlet />;
}
