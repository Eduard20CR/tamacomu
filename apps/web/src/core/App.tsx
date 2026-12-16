import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { ParkPage } from "../features/park/pages/ParkPage";

const router = createBrowserRouter([{ path: "/", element: <ParkPage /> }]);

export function App() {
  // One client per mount, so each mount starts with an empty cache.
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
