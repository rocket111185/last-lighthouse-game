import type { EnemyType } from '../types';
import type { World } from '../World';
import { Enemy } from './Enemy';
import { ENEMY_KINDS } from './enemyKinds';

export function createEnemy(type: EnemyType, x: number, y: number, world: World): Enemy {
  return new Enemy(ENEMY_KINDS[type], x, y, world);
}
