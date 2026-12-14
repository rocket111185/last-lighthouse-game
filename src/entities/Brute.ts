import { Enemy } from './Enemy';

export class Brute extends Enemy {
  damage = 25;
  scoreValue = 40;
  color = '#ff8fa3';

  constructor(x: number, y: number) {
    super(x, y, 22, 24, 4);
  }

  // brutes keep pushing through the light, just slower
  override move(dt: number): void {
    super.move(this.lit ? dt * 0.5 : dt);
  }

  protected override drawDetails(ctx: CanvasRenderingContext2D, r: number): void {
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
