import { randomRange } from '../utils/MathUtils';
import { Particle } from '../entities/Particle';

const MAX_PARTICLES = 1500;

export interface FlashRing {
  x: number;
  y: number;
  radius: number;
  age: number;
}

export class EffectsSystem {
  particles: Particle[] = [];
  flashRings: FlashRing[] = [];
  shakeTime = 0;
  shakePower = 0;
  screenFlash = 0;
  bannerText = '';
  bannerTime = 0;

  reset(): void {
    this.particles = [];
    this.flashRings = [];
    this.shakeTime = 0;
    this.shakePower = 0;
    this.screenFlash = 0;
    this.bannerText = '';
    this.bannerTime = 0;
  }

  update(dt: number): void {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);

    for (const ring of this.flashRings) ring.age += dt;
    this.flashRings = this.flashRings.filter((ring) => ring.age < 0.5);

    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.5);
    this.bannerTime = Math.max(0, this.bannerTime - dt);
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

  addFlashRing(x: number, y: number, radius: number): void {
    this.flashRings.push({ x, y, radius, age: 0 });
    this.screenFlash = 0.5;
  }

  shake(power: number, duration: number): void {
    this.shakePower = this.shakeTime > 0 ? Math.max(this.shakePower, power) : power;
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTime = 2.2;
  }
}
