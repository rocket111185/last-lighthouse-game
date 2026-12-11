import type { Player } from '../Player';
import { hexToRgba } from '../utils/format';
import { distance } from '../utils/math';

export abstract class Enemy {
  abstract readonly damage: number;
  abstract readonly scoreValue: number;
  abstract readonly color: string;
  readonly collidesWithIsland: boolean = true;

  hp: number;
  readonly maxHp: number;
  dead = false;
  lit = false;
  stunTimer = 0;

  protected vx = 0;
  protected vy = 0;

  constructor(
    public x: number,
    public y: number,
    public readonly radius: number,
    protected readonly speed: number,
    hp: number,
  ) {
    this.hp = hp;
    this.maxHp = hp;
  }

  update(dt: number, player: Player): void {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    this.move(dt, player);
  }

  protected move(dt: number, player: Player): void {
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  takeDamage(amount: number): boolean {
    if (this.dead) return false;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      return true;
    }
    return false;
  }

  applyFlash(flashX: number, flashY: number, flashRadius: number): { hit: boolean; killed: boolean } {
    if (this.dead) return { hit: false, killed: false };
    if (distance(this.x, this.y, flashX, flashY) > flashRadius + this.radius) {
      return { hit: false, killed: false };
    }
    this.stunTimer = 1.2;
    const killed = this.takeDamage(1.5);
    return { hit: true, killed };
  }

  abstract draw(ctx: CanvasRenderingContext2D): void;

  protected drawGhost(ctx: CanvasRenderingContext2D, tailDivisor = 160, eyeScale = 0.18): void {
    const r = this.radius;
    const alpha = 0.35 + 0.65 * (this.hp / this.maxHp);
    const time = performance.now() / tailDivisor;

    const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 2.4);
    glow.addColorStop(0, hexToRgba(this.color, 0.35 * alpha));
    glow.addColorStop(1, hexToRgba(this.color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    const flicker = this.lit && Math.sin(time * 6) > 0;
    ctx.fillStyle = flicker ? '#ffffff' : hexToRgba(this.color, alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, Math.PI, 0);
    for (let i = 0; i <= 4; i++) {
      const tx = this.x + r - (i * 2 * r) / 4;
      const ty = this.y + r * 0.9 + Math.sin(time + i * 1.7) * r * 0.18;
      ctx.lineTo(tx, ty);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0b1a2e';
    ctx.beginPath();
    ctx.arc(this.x - r * 0.35, this.y - r * 0.1, r * eyeScale, 0, Math.PI * 2);
    ctx.moveTo(this.x + r * (0.35 + eyeScale), this.y - r * 0.1);
    ctx.arc(this.x + r * 0.35, this.y - r * 0.1, r * eyeScale, 0, Math.PI * 2);
    ctx.fill();
  }
}