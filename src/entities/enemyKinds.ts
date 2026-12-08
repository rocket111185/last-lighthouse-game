import type { EnemyType } from '../types';
import { angryGhost, ghost, siren, type Look } from './looks';
import { chase, pushThroughLight, stayPut, zigzag, type Movement } from './movement';

/** Everything that makes one kind of enemy different from another. */
export interface EnemyKind {
  radius: number;
  speed: number;
  /** Seconds of plain beam light needed to dispel the enemy. */
  hp: number;
  /** Damage to the lighthouse when the enemy reaches the island. */
  damage: number;
  score: number;
  color: string;
  /** Lamp oil drained per second while the enemy is alive. */
  oilDrain: number;
  /** 'edge': swims in from off screen; 'surface': appears in the water near the island. */
  spawn: 'edge' | 'surface';
  movement: Movement;
  look: Look;
}

export const ENEMY_KINDS: Record<EnemyType, EnemyKind> = {
  wisp: {
    radius: 13, speed: 46, hp: 1, damage: 8, score: 10, color: '#7fe3ff', oilDrain: 0, spawn: 'edge',
    movement: chase,
    look: ghost({ tailPeriod: 160, eyeSize: 0.18 }),
  },
  runner: {
    radius: 10, speed: 82, hp: 0.55, damage: 6, score: 15, color: '#b7ff7f', oilDrain: 0, spawn: 'edge',
    movement: zigzag,
    look: ghost({ tailPeriod: 110, eyeSize: 0.22 }),
  },
  brute: {
    radius: 22, speed: 24, hp: 4, damage: 25, score: 40, color: '#ff8fa3', oilDrain: 0, spawn: 'edge',
    movement: pushThroughLight,
    look: angryGhost({ tailPeriod: 160, eyeSize: 0.18 }),
  },
  siren: {
    radius: 16, speed: 0, hp: 2.5, damage: 0, score: 50, color: '#d59bff', oilDrain: 3, spawn: 'surface',
    movement: stayPut,
    look: siren,
  },
};
