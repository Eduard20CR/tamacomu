import Phaser from "phaser";
import { PARK_HEIGHT, PARK_WIDTH, ParkScene } from "./ParkScene";

export function createParkGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: PARK_WIDTH,
    height: PARK_HEIGHT,
    scene: new ParkScene(),
  });
}
