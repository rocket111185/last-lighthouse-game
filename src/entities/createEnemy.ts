import type { EnemyType } from '../types';
import { Brute } from './Brute';
import type { Enemy } from './Enemy';
import { OilBarrel } from './OilBarrel';
import { Runner } from './Runner';
import { Siren } from './Siren';
import { Wisp } from './Wisp';

export function createEnemy(type: EnemyType, x: number, y: number): Enemy {
  switch (type) {
    case 'wisp':
      return new Wisp(x, y);
    case 'runner':
      return new Runner(x, y);
    case 'brute':
      return new Brute(x, y);
    case 'siren':
      return new Siren(x, y);
    case 'barrel':
      return new OilBarrel(x, y);
  }
}
