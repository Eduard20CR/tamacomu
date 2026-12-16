import { HttpError } from "../../../core/client";
import { useStatus } from "../hooks/useStatus";

export function ApiStatus() {
  const status = useStatus();

  if (status.isPending) {
    return <p>Checking the API…</p>;
  }
  if (status.isError) {
    // The API answers 503 when its database does not answer.
    const reason =
      status.error instanceof HttpError && status.error.status === 503
        ? "the database does not answer"
        : "the API does not answer";
    return <p role="alert">API error: {reason}</p>;
  }
  return <p>API ok · pgvector {status.data.pgvector}</p>;
}
