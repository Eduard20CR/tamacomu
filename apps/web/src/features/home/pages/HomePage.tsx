import { Link } from "react-router";

export function HomePage() {
  return (
    <main>
      <h1>Tamagumi</h1>
      <Link to="/app">Open the Park</Link>
    </main>
  );
}
