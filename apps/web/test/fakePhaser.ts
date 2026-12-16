// Phaser cannot load or draw in jsdom, so `setup.ts` replaces it with this
// fake, which records each Game it is asked to create.

type GameConfig = { parent?: HTMLElement; scene?: unknown };

export class Scene {
  readonly config: unknown;
  constructor(config?: unknown) {
    this.config = config;
  }
}

export class Game {
  readonly config: GameConfig;
  destroyed = false;
  constructor(config: GameConfig) {
    this.config = config;
    games.push(this);
  }
  destroy() {
    this.destroyed = true;
  }
}

export const AUTO = 0;

// The Games created since the last test started.
export const games: Game[] = [];

export default { AUTO, Game, Scene };
