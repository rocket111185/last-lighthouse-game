import { Brute } from '../entities/Brute';
import type { Enemy } from '../entities/Enemy';
import { Runner } from '../entities/Runner';
import { Siren } from '../entities/Siren';
import { Wisp } from '../entities/Wisp';
import type { EnemyType } from '../types';
import type { World } from '../World';

type EnemyConstructor = new (world: World, x: number, y: number) => Enemy;

/** A new enemy type is one new line here. */
const ENEMIES: Record<EnemyType, EnemyConstructor> = {
  wisp: Wisp,
  runner: Runner,
  brute: Brute,
  siren: Siren,
};

export function createEnemy(type: EnemyType, world: World, x: number, y: number): Enemy {
  return new ENEMIES[type](world, x, y);
}
