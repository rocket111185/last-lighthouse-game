import type { World } from '../World';
import { Ghost } from './Ghost';

export class Brute extends Ghost {
  damage = 25;
  scoreValue = 40;
  color = '#ff8fa3';

  constructor(world: World, x: number, y: number) {
    super(world, x, y, 22, 24, 4);
  }

  // brutes keep pushing through the light, just slower
  override move(dt: number): void {
    super.move(this.lit ? dt * 0.5 : dt);
  }

  override draw(ctx: CanvasRenderingContext2D): void {
    super.draw(ctx);
    const r = this.radius;

    // angry brows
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
