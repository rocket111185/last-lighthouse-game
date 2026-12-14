import { Brute } from '../entities/Brute';
import type { Enemy } from '../entities/Enemy';
import { OilBarrel } from '../entities/OilBarrel';
import { Runner } from '../entities/Runner';
import { Siren } from '../entities/Siren';
import { Wisp } from '../entities/Wisp';
import type { EnemyType } from '../types';

export class EnemyFactory {
  createEnemy(type: EnemyType, x: number, y: number): Enemy {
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
}