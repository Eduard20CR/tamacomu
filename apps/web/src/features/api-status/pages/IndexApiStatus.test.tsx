import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { server } from "../../../../test/server";
import { App } from "../../../App";

beforeEach(() => {
  window.history.pushState({}, "", "/status");
});

describe("the API status page", () => {
  it('is titled "API status"', async () => {
    server.use(http.get("/api/health", () => HttpResponse.error()));

    render(<App />);

    expect(
      screen.getByRole("heading", { name: "API status" }),
    ).toBeInTheDocument();
    await screen.findByRole("alert");
  });

  it('shows "API ok" and the pgvector version when the API is healthy', async () => {
    server.use(
      http.get("/api/health", () =>
        HttpResponse.json({ status: "ok", database: "ok", pgvector: "0.8.1" }),
      ),
    );

    render(<App />);

    expect(await screen.findByText(/API ok/)).toBeInTheDocument();
    expect(screen.getByText(/pgvector 0\.8\.1/)).toBeInTheDocument();
  });

  it("shows an error when the API answers that it has no database", async () => {
    server.use(
      http.get("/api/health", () =>
        HttpResponse.json(
          { status: "error", database: "unreachable" },
          { status: 503 },
        ),
      ),
    );

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "API error: the database does not answer",
    );
    expect(screen.queryByText(/API ok/)).not.toBeInTheDocument();
  });

  it("shows an error when the API cannot be reached", async () => {
    server.use(http.get("/api/health", () => HttpResponse.error()));

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "API error: the API does not answer",
    );
    expect(screen.queryByText(/API ok/)).not.toBeInTheDocument();
  });
});
