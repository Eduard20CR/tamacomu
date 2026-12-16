import Phaser from "phaser";

export const PARK_WIDTH = 800;
export const PARK_HEIGHT = 600;

// The Park, empty for now: only its background, no Gummies.
export class ParkScene extends Phaser.Scene {
  constructor() {
    super({ key: "Park" });
  }

  create() {
    this.add.rectangle(0, 0, PARK_WIDTH, PARK_HEIGHT, 0x8ccf6e).setOrigin(0, 0);
  }
}
