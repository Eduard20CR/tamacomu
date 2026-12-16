import { ApiStatus } from "../components/ApiStatus";

export function IndexHealth() {
  return (
    <main>
      <h1>API status</h1>
      <ApiStatus />
    </main>
  );
}
