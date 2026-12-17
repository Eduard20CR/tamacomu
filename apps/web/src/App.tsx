import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router";
import { IndexApiStatus } from "./features/api-status/pages/IndexApiStatus";
import { HomePage } from "./features/home/pages/HomePage";
import { ParkPage } from "./features/park/pages/ParkPage";

// Page paths never start with /api: that prefix belongs to the API.
const routes = [
  { path: "/", element: <HomePage /> },
  // Every page of the game goes under /app as a child, drawn in its Outlet.
  {
    path: "/app",
    element: <Outlet />,
    children: [{ index: true, element: <ParkPage /> }],
  },
  { path: "/status", element: <IndexApiStatus /> },
];

export function App() {
  // One client and one router per mount, so each mount starts with an empty
  // cache and on the page the browser's URL names.
  const [queryClient] = useState(() => new QueryClient());
  const [router] = useState(() => createBrowserRouter(routes));

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
