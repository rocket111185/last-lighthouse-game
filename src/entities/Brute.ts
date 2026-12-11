import type { Player } from '../Player';
import { Enemy } from './Enemy';

export class Brute extends Enemy {
  readonly damage = 25;
  readonly scoreValue = 40;
  readonly color = '#ff8fa3';

  constructor(x: number, y: number) {
    super(x, y, 22, 24, 4);
  }

  protected override move(dt: number, player: Player): void {
    super.move(this.lit ? dt * 0.5 : dt, player);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.drawGhost(ctx);

    const r = this.radius;
    ctx.strokeStyle = '#0b1a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.x - r * 0.6, this.y - r * 0.45);
    ctx.lineTo(this.x - r * 0.15, this.y - r * 0.3);
    ctx.moveTo(this.x + r * 0.6, this.y - r * 0.45);
    ctx.lineTo(this.x + r * 0.15, this.y - r * 0.3);
    ctx.stroke();
  }
}