import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { IndexHealth } from "./features/api-status/pages/IndexHealth";
import { ParkPage } from "./features/park/pages/ParkPage";

// Page paths never start with /api: that prefix belongs to the API.
const routes = [
  { path: "/", element: <ParkPage /> },
  { path: "/status", element: <IndexHealth /> },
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
