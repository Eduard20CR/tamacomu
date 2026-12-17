import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { AuthProvider } from "react-oidc-context";
import { createBrowserRouter, RouterProvider } from "react-router";
import { userManager } from "./core/auth";
import { IndexApiStatus } from "./features/api-status/pages/IndexApiStatus";
import { AppLayout } from "./features/auth/pages/AppLayout";
import { AuthCallbackPage } from "./features/auth/pages/AuthCallbackPage";
import { RequireAuth } from "./features/auth/pages/RequireAuth";
import { HomePage } from "./features/home/pages/HomePage";
import { ParkPage } from "./features/park/pages/ParkPage";

// Page paths never start with /api: that prefix belongs to the API.
const routes = [
  { path: "/", element: <HomePage /> },
  // Every page of the game goes under /app as a child, drawn in the Outlet of
  // RequireAuth, so each one needs a session.
  {
    path: "/app",
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [{ index: true, element: <ParkPage /> }],
      },
    ],
  },
  { path: "/auth/callback", element: <AuthCallbackPage /> },
  { path: "/status", element: <IndexApiStatus /> },
];

export function App() {
  // One client and one router per mount, so each mount starts with an empty
  // cache and on the page the browser's URL names.
  const [queryClient] = useState(() => new QueryClient());
  const [router] = useState(() => createBrowserRouter(routes));

  return (
    <AuthProvider userManager={userManager}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </AuthProvider>
  );
}
