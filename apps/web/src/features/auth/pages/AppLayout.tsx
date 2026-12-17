import { Outlet } from "react-router";
import { useSignOut } from "../hooks/useSignOut";

// The layout of every page under /app, inside RequireAuth.
export function AppLayout() {
  const signOut = useSignOut();

  return (
    <>
      <header>
        <button type="button" onClick={() => void signOut()}>
          Log out
        </button>
      </header>
      <Outlet />
    </>
  );
}
