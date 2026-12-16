import { useEffect, useRef } from "react";
import { createParkGame } from "../game/createParkGame";

export function ParkGame() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }
    const game = createParkGame(containerRef.current);
    return () => {
      game.destroy(true);
    };
  }, []);

  return <div ref={containerRef} />;
}
