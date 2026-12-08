import { HEIGHT, WIDTH } from './config';
import { Particle } from './entities/Particle';
import { randomRange } from './lib/random';

const MAX_PARTICLES = 1500;
const RING_LIFETIME = 0.5;

interface FlashRing {
  x: number;
  y: number;
  radius: number;
  age: number;
}

/** Short-lived visual effects: particles, flash rings, the screen flash and screen shake. */
export class Effects {
  private particles: Particle[] = [];
  private rings: FlashRing[] = [];
  private screenFlash = 0;
  private shakeTime = 0;
  private shakePower = 0;

  get particleCount(): number {
    return this.particles.length;
  }

  clear(): void {
    this.particles = [];
    this.rings = [];
  }

  spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randomRange(20, 140);
      const life = randomRange(0.35, 0.9);
      const size = randomRange(1.5, 3.5);
      this.particles.push(new Particle(x, y, color, angle, speed, life, size));
    }
  }

  flashRing(x: number, y: number, radius: number): void {
    this.rings.push({ x, y, radius, age: 0 });
    this.screenFlash = 0.5;
  }

  shake(power: number, duration: number): void {
    this.shakePower = this.shakeTime > 0 ? Math.max(this.shakePower, power) : power;
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt: number): void {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);
    for (const ring of this.rings) ring.age += dt;
    this.rings = this.rings.filter((ring) => ring.age < RING_LIFETIME);
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.5);
  }

  /** Moves the camera for screen shake; call it between ctx.save() and ctx.restore(). */
  applyShake(ctx: CanvasRenderingContext2D): void {
    if (this.shakeTime <= 0) return;
    ctx.translate(randomRange(-1, 1) * this.shakePower, randomRange(-1, 1) * this.shakePower);
  }

  /** Effects that live in the world: particles and flash rings. */
  drawWorld(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) p.draw(ctx);
    for (const ring of this.rings) {
      const t = ring.age / RING_LIFETIME;
      ctx.strokeStyle = `rgba(255, 250, 230, ${0.8 * (1 - t)})`;
      ctx.lineWidth = 6 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius * Math.min(1, t * 1.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /** Effects drawn over the whole screen. */
  drawScreen(ctx: CanvasRenderingContext2D): void {
    if (this.screenFlash <= 0) return;
    ctx.fillStyle = `rgba(255, 250, 230, ${this.screenFlash * 0.35})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}
