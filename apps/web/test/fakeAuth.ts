// The tests never reach Cognito, so `setup.ts` replaces react-oidc-context's
// AuthProvider and useAuth with these fakes. Each test sets the session it
// needs on `auth` before it renders, and checks which sign-in or sign-out
// `auth` was asked to start. hasAuthParams stays the library's own.
import type { ReactNode } from "react";
import { vi } from "vitest";

type FakeUser = {
  access_token?: string;
  refresh_token?: string;
  profile: { sub: string };
  state?: unknown;
};

function freshAuth() {
  return {
    isLoading: false,
    isAuthenticated: false,
    user: null as FakeUser | null,
    error: undefined as Error | undefined,
    activeNavigator: undefined as string | undefined,
    signinRedirect: vi.fn(() => Promise.resolve()),
    signinSilent: vi.fn(() => Promise.resolve(null as FakeUser | null)),
    signoutRedirect: vi.fn(() => Promise.resolve()),
  };
}

export const auth = freshAuth();

export function resetAuth() {
  Object.assign(auth, freshAuth());
}

export const loggedInUser: FakeUser = {
  access_token: "access-token",
  refresh_token: "refresh",
  profile: { sub: "cognito-sub" },
};

export function logIn(changes: Partial<FakeUser> = {}) {
  auth.isAuthenticated = true;
  auth.user = { ...loggedInUser, ...changes };
}

export const useAuth = vi.fn(() => auth);

export function AuthProvider({ children }: { children: ReactNode }) {
  return children;
}
