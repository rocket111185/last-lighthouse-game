import type { EnemyType } from '../types';
import { Brute } from './Brute';
import type { Enemy, EnemyContext } from './Enemy';
import { Runner } from './Runner';
import { Siren } from './Siren';
import { Wisp } from './Wisp';

export function createEnemy(type: EnemyType, x: number, y: number, context: EnemyContext): Enemy {
  switch (type) {
    case 'wisp':
      return new Wisp(x, y, context);
    case 'runner':
      return new Runner(x, y, context);
    case 'brute':
      return new Brute(x, y, context);
    case 'siren':
      return new Siren(x, y, context);
  }
}