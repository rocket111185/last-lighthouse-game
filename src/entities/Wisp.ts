import { Enemy } from './Enemy';
import { drawGhost } from './drawGhost';

export class Wisp extends Enemy {
  damage = 8;
  scoreValue = 10;
  color = '#7fe3ff';

  constructor(x: number, y: number) {
    super(x, y, 13, 46, 1);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    drawGhost(ctx, this, { color: this.color, tailPeriod: 160, eyeSize: 0.18 });
  }
}
