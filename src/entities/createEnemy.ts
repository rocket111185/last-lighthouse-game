import type { EnemyType } from '../types';
import { Enemy } from './Enemy';
import { ENEMY_KINDS } from './enemyKinds';

export function createEnemy(type: EnemyType, x: number, y: number): Enemy {
  return new Enemy(ENEMY_KINDS[type], x, y);
}
