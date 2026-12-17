// The tests never reach Cognito, so `setup.ts` replaces react-oidc-context's
// AuthProvider and useAuth with these fakes. Each test sets the session it
// needs on `auth` before it renders, says what Cognito answers through
// `cognito`, and checks which sign-in or sign-out `auth` was asked to start.
// hasAuthParams stays the library's own.
import { type ReactNode, useSyncExternalStore } from "react";
import { vi } from "vitest";

type FakeUser = {
  access_token?: string;
  refresh_token?: string;
  profile: { sub: string };
  state?: unknown;
};

type FakeAuthError = Error & { source?: string };

type NavigatorName = "signinRedirect" | "signinSilent" | "signoutRedirect";

function freshCognito() {
  return {
    signinRedirect: vi.fn(() => new Promise<null>(() => {})),
    signinSilent: vi.fn(() => Promise.resolve(null as FakeUser | null)),
    signoutRedirect: vi.fn(() => new Promise<null>(() => {})),
  };
}

export const cognito = freshCognito();

// Like the library, a sign-in or sign-out never rejects: each step changes the
// state, which gives a new `auth` object, and a failure sets `auth.error` with
// its `source` and resolves null.
function fakeNavigator(name: NavigatorName) {
  return vi.fn<(args?: unknown) => Promise<FakeUser | null>>(async () => {
    changeAuth({ isLoading: true, activeNavigator: name });
    try {
      const user = await cognito[name]();
      if (user) {
        changeAuth({ user, isAuthenticated: true, error: undefined });
      }
      return user;
    } catch {
      changeAuth({
        error: Object.assign(new Error(`${name} failed`), { source: name }),
      });
      return null;
    } finally {
      changeAuth({ isLoading: false, activeNavigator: undefined });
    }
  });
}

function freshAuth() {
  return {
    isLoading: false,
    isAuthenticated: false,
    user: null as FakeUser | null,
    error: undefined as FakeAuthError | undefined,
    activeNavigator: undefined as NavigatorName | undefined,
    signinRedirect: fakeNavigator("signinRedirect"),
    signinSilent: fakeNavigator("signinSilent"),
    signoutRedirect: fakeNavigator("signoutRedirect"),
  };
}

export const auth = freshAuth();

export function resetAuth() {
  Object.assign(cognito, freshCognito());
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

const listeners = new Set<() => void>();
let authVersion = 0;

function changeAuth(changes: Partial<typeof auth>) {
  Object.assign(auth, changes);
  authVersion += 1;
  listeners.forEach((listener) => {
    listener();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAuth() {
  useSyncExternalStore(subscribe, () => authVersion);
  return { ...auth };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return children;
}
