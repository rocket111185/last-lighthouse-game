import type { FlashEvent } from '../EventBus';
import { GameManager } from '../GameManager';
import { hexToRgba } from '../utils/ColorUtils';
import { distance } from '../utils/MathUtils';
import type { Entity } from './Entity';
import { applyVelocity, steerTowards, type Steerable } from './Movement';

export abstract class Enemy implements Entity, Steerable {
  dead = false;
  lit = false;

  vx = 0;
  vy = 0;

  hp: number;
  maxHp: number;

  damage = 10;
  scoreValue = 10;
  color = '#ffffff';
  stunTimer = 0;
  chaseTarget: { x: number; y: number } | null = null;

  protected eyeRadius = 0.18;
  protected animationPeriod = 160;

  private readonly unsubscribeFlash: () => void;

  constructor(
    public x: number,
    public y: number,
    public radius: number,
    public speed: number,
    hp: number,
  ) {
    this.hp = hp;
    this.maxHp = hp;
    this.unsubscribeFlash = GameManager.instance.events.on('flash', this.onFlash);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const r = this.radius;
    const alpha = 0.35 + 0.65 * (this.hp / this.maxHp);
    const time = performance.now() / this.animationPeriod;

    // glow
    const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 2.4);
    glow.addColorStop(0, hexToRgba(this.color, 0.35 * alpha));
    glow.addColorStop(1, hexToRgba(this.color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // body with a wavy tail
    this.drawBody(ctx, r, alpha, time);
    this.drawDetails(ctx, r);
		this.drawEyes(ctx, r);
  }

  protected drawBody(
    ctx: CanvasRenderingContext2D,
    r: number,
    alpha: number,
    time: number,
  ): void {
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
  }

	protected drawEyes(ctx: CanvasRenderingContext2D, r: number): void {
    ctx.fillStyle = '#0b1a2e';
    ctx.beginPath();
    ctx.arc(this.x - r * 0.35, this.y - r * 0.1, r * this.eyeRadius, 0, Math.PI * 2);
    ctx.moveTo(this.x + r * 0.53, this.y - r * 0.1);
    ctx.arc(this.x + r * 0.35, this.y - r * 0.1, r * this.eyeRadius, 0, Math.PI * 2);
    ctx.fill();
	}

  protected drawDetails(_ctx: CanvasRenderingContext2D, _r: number): void {}

  update(dt: number): void {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }

    this.move(dt);
  }

  move(dt: number): void {
    const target = this.chaseTarget ?? GameManager.instance.player;
    steerTowards(this, target.x, target.y);
    applyVelocity(this, dt);
  }

  takeDamage(amount: number): void {
    if (this.dead) return;

    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dispose();
      this.onDeath();
    }
  }

  dispose(): void {
    if (this.dead) return;
    this.dead = true;
    this.unsubscribeFlash();
  }

  protected onDeath(): void {
    const gm = GameManager.instance;
    gm.addScore(this.scoreValue);
    gm.game.spawnParticles(this.x, this.y, this.color, 16);
    gm.game.playSound('kill');
  }

  private readonly onFlash = (event: FlashEvent): void => {
    if (this.dead) return;

    if (distance(this.x, this.y, event.x, event.y) > event.radius + this.radius) {
      return;
    }

    this.stunTimer = 1.2;
    GameManager.instance.game.spawnParticles(this.x, this.y, '#ffffff', 3);
    this.takeDamage(1.5);
  };
}
