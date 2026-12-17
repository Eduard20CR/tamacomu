import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { logIn } from "../../../../test/fakeAuth";
import { server } from "../../../../test/server";
import { useMe } from "./useMe";

function withQueryClient() {
  const queryClient = new QueryClient();
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useMe", () => {
  it("asks for the User again when another User logs in, without reusing the first User's data", async () => {
    const ada = { id: "1f0c7a3e-1111-4c1e-9a3b-6f2d7c9e1a10", name: "Ada" };
    const grace = { id: "2a9d4b6f-2222-4d8e-9a3b-6f2d7c9e1a10", name: "Grace" };
    server.use(
      http.get("/api/me", ({ request }) =>
        HttpResponse.json(
          request.headers.get("Authorization") === "Bearer ada-token"
            ? ada
            : grace,
        ),
      ),
    );
    logIn({ access_token: "ada-token", profile: { sub: "ada-sub" } });
    const { result, rerender } = renderHook(() => useMe(), {
      wrapper: withQueryClient(),
    });
    await waitFor(() => {
      expect(result.current.data?.name).toBe("Ada");
    });

    logIn({ access_token: "grace-token", profile: { sub: "grace-sub" } });
    rerender();

    await waitFor(() => {
      expect(result.current.data?.name).toBe("Grace");
    });
  });
});
