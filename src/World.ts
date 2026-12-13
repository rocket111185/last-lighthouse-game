import type { Player } from './model/Player';
import type { SoundName } from './SoundPlayer';

/** What entities may use from the game. Passed in explicitly instead of a global singleton. */
export interface World {
  readonly player: Player;
  spawnParticles(x: number, y: number, color: string, count: number): void;
  playSound(name: SoundName): void;
  /** Counts a dispelled enemy and adds its points to the score. */
  addKill(points: number): void;
}
