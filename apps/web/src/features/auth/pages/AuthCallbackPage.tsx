import { hasAuthParams, useAuth } from "react-oidc-context";
import { Link, Navigate } from "react-router";

// Only a path on this site: it starts with one "/", not with "//" or "/\",
// which a browser reads as another site.
function internalPathOr(path: unknown, fallback: string): string {
  return typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.startsWith("/\\")
    ? path
    : fallback;
}

function LoginError({ message }: { message: string }) {
  return (
    <main>
      <p role="alert">{message}</p>
      <Link to="/">Back to the Home</Link>
    </main>
  );
}

// Managed Login sends the browser back here with ?code=...&state=...; the
// AuthProvider exchanges the code for tokens.
export function AuthCallbackPage() {
  const auth = useAuth();
  // The same check the AuthProvider makes before it finishes a login.
  const hasCode = hasAuthParams();

  if (auth.error) {
    return <LoginError message={`The login failed: ${auth.error.message}`} />;
  }
  if (auth.isLoading) {
    return <p role="status">Loading…</p>;
  }
  if (auth.isAuthenticated) {
    // Only a login finished just now says where to return. `replace`: the URL
    // with the one-time code must not stay in the browser history.
    const to = hasCode ? internalPathOr(auth.user?.state, "/app") : "/app";
    return <Navigate to={to} replace />;
  }
  if (!hasCode) {
    return <LoginError message="There is no login to finish." />;
  }
  return <p role="status">Loading…</p>;
}
