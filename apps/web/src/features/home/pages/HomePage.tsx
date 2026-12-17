import { useAuth } from "react-oidc-context";
import { Link } from "react-router";
import { useSignIn } from "../../auth/hooks/useSignIn";
import { useSignUp } from "../../auth/hooks/useSignUp";

export function HomePage() {
  const auth = useAuth();
  const signIn = useSignIn();
  const signUp = useSignUp();

  return (
    <main>
      <h1>Tamagumi</h1>
      {auth.isAuthenticated ? (
        <Link to="/app">Open the Park</Link>
      ) : (
        <>
          <button type="button" onClick={() => void signIn()}>
            Log in
          </button>
          <button type="button" onClick={() => void signUp()}>
            Sign up
          </button>
        </>
      )}
    </main>
  );
}
