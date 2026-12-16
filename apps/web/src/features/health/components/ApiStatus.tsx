import { HttpError } from "../../../core/client";
import { useHealth } from "../hooks/useHealth";

export function ApiStatus() {
  const health = useHealth();

  if (health.isPending) {
    return <p>Checking the API…</p>;
  }
  if (health.isError) {
    // The API answers 503 when its database does not answer.
    const reason =
      health.error instanceof HttpError && health.error.status === 503
        ? "the database does not answer"
        : "the API does not answer";
    return <p role="alert">API error: {reason}</p>;
  }
  return <p>API ok · pgvector {health.data.pgvector}</p>;
}
