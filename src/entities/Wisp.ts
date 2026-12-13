import type { World } from '../World';
import { Ghost } from './Ghost';

export class Wisp extends Ghost {
  damage = 8;
  scoreValue = 10;
  color = '#7fe3ff';

  constructor(world: World, x: number, y: number) {
    super(world, x, y, 13, 46, 1);
  }
}
