import { GameManager } from '../GameManager';
import { Utils } from '../Utils';
import { Enemy } from './Enemy';

export class Wisp extends Enemy {
  readonly damage = 8;
  readonly scoreValue = 10;
  readonly color = '#7fe3ff';
  private readonly speed = 46;

  constructor(x: number, y: number) {
    super(x, y, 13, 1);
  }

  protected act(dt: number): void {
    const player = GameManager.instance.player;
    this.moveTowards(player.x, player.y, this.speed, dt);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const r = this.radius;
    const alpha = 0.35 + 0.65 * (this.hp / this.maxHp);
    const time = performance.now() / 160;

    // glow
    const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 2.4);
    glow.addColorStop(0, Utils.hexToRgba('#7fe3ff', 0.35 * alpha));
    glow.addColorStop(1, Utils.hexToRgba('#7fe3ff', 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // body with a wavy tail
    const flicker = this.lit && Math.sin(time * 6) > 0;
    ctx.fillStyle = flicker ? '#ffffff' : Utils.hexToRgba('#7fe3ff', alpha);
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
  }
}