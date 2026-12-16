import { ApiStatus } from "../../health/components/ApiStatus";
import { ParkGame } from "../components/ParkGame";

export function ParkPage() {
  return (
    <main>
      <h1>Tamagumi</h1>
      <ApiStatus />
      <ParkGame />
    </main>
  );
}
