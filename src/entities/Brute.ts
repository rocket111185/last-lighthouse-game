import { GameManager } from '../GameManager';
import { Utils } from '../Utils';
import { Enemy } from './Enemy';

export class Brute extends Enemy {
  readonly damage = 25;
  readonly scoreValue = 40;
  readonly color = '#ff8fa3';
  private readonly speed = 24;

  constructor(x: number, y: number) {
    super(x, y, 22, 4);
  }

  // brutes keep pushing through the light, just slower
  protected act(dt: number): void {
    const player = GameManager.instance.player;
    const speed = this.lit ? this.speed * 0.5 : this.speed;
    this.moveTowards(player.x, player.y, speed, dt);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const r = this.radius;
    const alpha = 0.35 + 0.65 * (this.hp / this.maxHp);
    const time = performance.now() / 160;

    // glow
    const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 2.4);
    glow.addColorStop(0, Utils.hexToRgba('#ff8fa3', 0.35 * alpha));
    glow.addColorStop(1, Utils.hexToRgba('#ff8fa3', 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // body with a wavy tail
    const flicker = this.lit && Math.sin(time * 6) > 0;
    ctx.fillStyle = flicker ? '#ffffff' : Utils.hexToRgba('#ff8fa3', alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, Math.PI, 0);
    for (let i = 0; i <= 4; i++) {
      const tx = this.x + r - (i * 2 * r) / 4;
      const ty = this.y + r * 0.9 + Math.sin(time + i * 1.7) * r * 0.18;
      ctx.lineTo(tx, ty);
    }
    ctx.closePath();
    ctx.fill();

    // eyes
    ctx.fillStyle = '#0b1a2e';
    ctx.beginPath();
    ctx.arc(this.x - r * 0.35, this.y - r * 0.1, r * 0.18, 0, Math.PI * 2);
    ctx.moveTo(this.x + r * 0.53, this.y - r * 0.1);
    ctx.arc(this.x + r * 0.35, this.y - r * 0.1, r * 0.18, 0, Math.PI * 2);
    ctx.fill();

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