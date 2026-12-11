import { Enemy } from './Enemy';

export class Wisp extends Enemy {
  readonly damage = 8;
  readonly scoreValue = 10;
  readonly color = '#7fe3ff';

  constructor(x: number, y: number) {
    super(x, y, 13, 46, 1);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.drawGhost(ctx);
  }
}