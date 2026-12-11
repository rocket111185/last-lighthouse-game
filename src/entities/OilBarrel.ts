import { CENTER_X, WIDTH } from '../config';

export const BARREL_OIL_REWARD = 25;

export class OilBarrel {
  readonly radius = 12;
  readonly color = '#c8893a';
  dead = false;
  lit = false;

  private readonly speed = 36;
  private readonly direction: number;
  private readonly maxProgress = 0.6;
  private progress = 0;
  private bob = Math.random() * Math.PI * 2;

  constructor(
    public x: number,
    public y: number,
  ) {
    this.direction = x < CENTER_X ? 1 : -1;
  }

  update(dt: number): void {
    this.bob += dt * 2;
    this.x += this.direction * this.speed * dt;
    this.y += Math.sin(this.bob) * 10 * dt;
    if (this.x < -40 || this.x > WIDTH + 40) {
      this.dead = true;
    }
  }

  applyLight(power: number, dt: number): boolean {
    if (this.dead) return false;
    this.progress += power * dt;
    if (this.progress >= this.maxProgress) {
      this.progress = this.maxProgress;
      this.dead = true;
      return true;
    }
    return false;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.bob) * 0.25);
    ctx.fillStyle = this.lit ? '#e8b46a' : this.color;
    ctx.beginPath();
    ctx.roundRect(-9, -12, 18, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#6b4520';
    ctx.fillRect(-9, -7, 18, 3);
    ctx.fillRect(-9, 4, 18, 3);
    ctx.restore();

    const ratio = this.progress / this.maxProgress;
    if (ratio > 0) {
      ctx.strokeStyle = '#ffcf6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 19, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
      ctx.stroke();
    }
  }
}