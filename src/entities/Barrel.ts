import { CENTER_X, WIDTH } from '../config';
import { GameManager } from '../GameManager';

const SPEED = 36;
/** Seconds of plain beam light needed to pull a barrel in. */
const CATCH_TIME = 0.6;
const OIL = 25;

/** A barrel of lamp oil drifting past the island. Hold it in the light to pull it in. */
export class Barrel {
  readonly radius = 12;
  lit = false;
  /** Caught or drifted away: either way the game can forget it. */
  done = false;
  private light = 0;
  private bob = Math.random() * Math.PI * 2;
  private readonly direction: number;

  constructor(
    public x: number,
    public y: number,
  ) {
    this.direction = x < CENTER_X ? 1 : -1;
  }

  update(dt: number): void {
    this.bob += dt * 2;
    this.x += this.direction * SPEED * dt;
    this.y += Math.sin(this.bob) * 10 * dt;
    if (this.x < -40 || this.x > WIDTH + 40) this.done = true;
  }

  takeLight(amount: number): void {
    if (this.done) return;
    this.light += amount;
    if (this.light >= CATCH_TIME) {
      this.done = true;
      GameManager.instance.player.refillOil(OIL);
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

    const progress = Math.min(1, this.light / CATCH_TIME);
    if (progress > 0) {
      ctx.strokeStyle = '#ffcf6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 19, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }
  }
}
