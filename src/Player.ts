import { CENTER_X, CENTER_Y } from './config';
import type { EventBus } from './EventBus';
import { angleDiff, angleTo, clamp, distance } from './lib/math';

export const FLASH_COST = 20;
export const FLASH_COOLDOWN = 5;
export const FLASH_RADIUS = 220;

/**
 * The lighthouse: its health, the lamp oil and the beam.
 * State changes only through methods, so the rules (oil never exceeds the tank,
 * a flash needs oil and a cooled-down lamp) live in one place.
 */
export class Player {
  readonly x = CENTER_X;
  readonly y = CENTER_Y;
  readonly maxHp = 100;
  readonly maxOil = 100;

  private _hp = this.maxHp;
  private _oil = this.maxOil;
  private _beamAngle = -Math.PI / 2;
  private _focusing = false;
  private _flashCooldown = 0;

  constructor(private readonly events: EventBus) {}

  get hp(): number {
    return this._hp;
  }

  get oil(): number {
    return this._oil;
  }

  get beamAngle(): number {
    return this._beamAngle;
  }

  get focusing(): boolean {
    return this._focusing;
  }

  get flashCooldown(): number {
    return this._flashCooldown;
  }

  get isDead(): boolean {
    return this._hp <= 0;
  }

  get canFlash(): boolean {
    return this._flashCooldown <= 0 && this._oil >= FLASH_COST;
  }

  get beamLength(): number {
    if (this._oil <= 0) return 260;
    return this._focusing ? 430 : 300;
  }

  get beamHalfAngle(): number {
    return this._focusing ? 0.13 : 0.3;
  }

  get beamPower(): number {
    if (this._oil <= 0) return 0.4;
    return this._focusing ? 2.2 : 1;
  }

  /** Is a circle at (x, y) with the given radius inside the beam? */
  illuminates(x: number, y: number, radius: number): boolean {
    const dist = distance(this.x, this.y, x, y);
    const spread = this.beamHalfAngle + Math.atan2(radius, Math.max(dist, 1));
    const offAxis = Math.abs(angleDiff(angleTo(this.x, this.y, x, y), this._beamAngle));
    return dist - radius < this.beamLength && offAxis < spread;
  }

  /** Turns the beam towards a point, no faster than the lamp can rotate. */
  aimAt(x: number, y: number, dt: number): void {
    const maxStep = (this._focusing ? 2.2 : 3.6) * dt;
    const diff = angleDiff(angleTo(this.x, this.y, x, y), this._beamAngle);
    this._beamAngle += clamp(diff, -maxStep, maxStep);
  }

  /** A focused beam is narrower and longer, but needs oil. */
  setFocus(wanted: boolean): void {
    this._focusing = wanted && this._oil > 0;
  }

  /** Burns lamp oil and cools down the flash. */
  update(dt: number): void {
    this.drainOil((this._focusing ? 3 : 1) * dt);
    this._flashCooldown = Math.max(0, this._flashCooldown - dt);
  }

  /** Returns false when the flash is not ready or there is not enough oil. */
  tryFlash(): boolean {
    if (!this.canFlash) return false;
    this._oil -= FLASH_COST;
    this._flashCooldown = FLASH_COOLDOWN;
    this.events.emit('flash', { x: this.x, y: this.y, radius: FLASH_RADIUS });
    return true;
  }

  takeDamage(amount: number): void {
    this._hp = Math.max(0, this._hp - amount);
    this.events.emit('hurt', { amount });
  }

  repair(amount: number): void {
    this._hp = Math.min(this.maxHp, this._hp + amount);
  }

  refillOil(amount: number): void {
    this._oil = Math.min(this.maxOil, this._oil + amount);
  }

  drainOil(amount: number): void {
    this._oil = Math.max(0, this._oil - amount);
    if (this._oil <= 0) this._focusing = false;
  }
}
