import { EventBus } from './EventBus';
import type { Game } from './Game';
import { Player } from './Player';

/**
 * Global access point to the shared game state.
 * Any part of the game can reach the player, the score, the events or the game itself
 * through GameManager.instance.
 */
export class GameManager {
  private static _instance: GameManager | undefined;

  static get instance(): GameManager {
    if (!GameManager._instance) {
      GameManager._instance = new GameManager();
    }
    return GameManager._instance;
  }

  private constructor() {}

  game!: Game;
  readonly events = new EventBus();
  player = new Player(this.events);
  score = 0;
  kills = 0;
  wave = 0;

  addScore(points: number): void {
    this.score += points;
    this.kills++;
  }

  reset(): void {
    this.player = new Player(this.events);
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
  }
}
