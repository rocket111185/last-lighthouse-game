import type { Entity } from './Entity';
import { applyVelocity, type Movable } from './Movement';

export class Particle implements Entity, Movable {
  dead = false;
  vx: number;
  vy: number;
  private life: number;
  private readonly maxLife: number;

  constructor(
    public x: number,
    public y: number,
    private readonly color: string,
    angle: number,
    speed: number,
    life: number,
    public radius: number,
  ) {
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = life;
    this.maxLife = life;
  }

  update(dt: number): void {
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      return;
    }

    const drag = Math.pow(0.08, dt);
    this.vx *= drag;
    this.vy *= drag;
    applyVelocity(this, dt);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const t = Math.max(0, this.life / this.maxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * (0.5 + 0.5 * t), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
