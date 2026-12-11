import type { Player } from '../Player';
import { hexToRgba } from '../utils/format';
import { Enemy } from './Enemy';

export class Siren extends Enemy {
  readonly damage = 0;
  readonly scoreValue = 50;
  readonly color = '#d59bff';
  override readonly collidesWithIsland = false;
  private song = 0;

  constructor(x: number, y: number) {
    super(x, y, 16, 0, 2.5);
  }

  protected override move(_dt: number, _player: Player): void {}

  override update(dt: number, player: Player): void {
    super.update(dt, player);
    this.song += dt;
    player.consumeOil(3 * dt);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const r = this.radius;
    const alpha = 0.4 + 0.6 * (this.hp / this.maxHp);

    for (let i = 0; i < 2; i++) {
      const pulse = ((this.song + i * 0.6) % 1.2) / 1.2;
      ctx.strokeStyle = hexToRgba(this.color, 0.45 * (1 - pulse));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r + pulse * 46, 0, Math.PI * 2);
      ctx.stroke();
    }

    const flicker = this.lit && Math.sin(performance.now() / 27) > 0;
    ctx.fillStyle = flicker ? '#ffffff' : hexToRgba(this.color, alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0b1a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x - r * 0.35, this.y - r * 0.15, r * 0.18, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.moveTo(this.x + r * 0.53, this.y - r * 0.15);
    ctx.arc(this.x + r * 0.35, this.y - r * 0.15, r * 0.18, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#0b1a2e';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + r * 0.4, r * 0.16, r * (0.12 + 0.08 * Math.sin(this.song * 8)), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}