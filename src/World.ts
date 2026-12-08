import type { EventBus } from './EventBus';
import type { Player } from './Player';

export type SoundName = 'kill' | 'hurt' | 'flash' | 'barrel' | 'wave' | 'start' | 'denied' | 'gameover';

/**
 * The part of the game that enemies and barrels are allowed to touch.
 * It is passed to them through the constructor: no global access, and a test
 * can hand them a fake world.
 */
export interface World {
  readonly player: Player;
  readonly events: EventBus;
  addKill(points: number): void;
  spawnParticles(x: number, y: number, color: string, count: number): void;
  playSound(name: SoundName): void;
}
