import { CENTER_X, WIDTH } from '../config';
import { GameManager } from '../GameManager';

export class OilBarrel {
  readonly radius = 12;
  lit = false;
  dead = false;

  private readonly speed = 36;
  private readonly maxCharge = 0.6;
  private readonly direction: number;
  private charge = 0;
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

  illuminate(amount: number): void {
    if (this.dead || amount <= 0) return;
    this.charge = Math.min(this.maxCharge, this.charge + amount);
    if (this.charge >= this.maxCharge) {
      this.dead = true;
      GameManager.instance.player.refillOil(25);
      GameManager.instance.game.spawnParticles(this.x, this.y, '#ffcf6b', 14);
      GameManager.instance.game.playSound('barrel');
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.bob) * 0.25);
    ctx.fillStyle = this.lit ? '#e8b46a' : '#c8893a';
    ctx.beginPath();
    ctx.roundRect(-9, -12, 18, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#6b4520';
    ctx.fillRect(-9, -7, 18, 3);
    ctx.fillRect(-9, 4, 18, 3);
    ctx.restore();

    const progress = this.charge / this.maxCharge;
    if (progress > 0) {
      ctx.strokeStyle = '#ffcf6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 19, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }
  }
}