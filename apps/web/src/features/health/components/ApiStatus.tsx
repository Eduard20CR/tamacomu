import { useHealth } from "../hooks/useHealth";

export function ApiStatus() {
  const health = useHealth();

  if (health.isPending) {
    return <p>Checking the API…</p>;
  }
  return <p>API ok · pgvector {health.data?.pgvector}</p>;
}
