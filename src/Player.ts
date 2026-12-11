import { CENTER_X, CENTER_Y } from './config';
import type { EventBus } from './EventBus';
import { angleDiff, angleTo, clamp, distance } from './utils/math';

export const FLASH_COST = 20;
export const FLASH_COOLDOWN = 5;
export const FLASH_RADIUS = 220;

export class Player {
  readonly x = CENTER_X;
  readonly y = CENTER_Y;
  readonly maxHp = 100;
  readonly maxOil = 100;

  private _hp = 100;
  private _oil = 100;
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

  setFocusing(active: boolean): void {
    this._focusing = active && this._oil > 0;
  }

  rotateBeam(targetAngle: number, dt: number): void {
    const maxStep = (this._focusing ? 2.2 : 3.6) * dt;
    const diff = angleDiff(targetAngle, this._beamAngle);
    this._beamAngle += clamp(diff, -maxStep, maxStep);
  }

  drainOil(dt: number): void {
    const rate = this._focusing ? 3 : 1;
    this.consumeOil(rate * dt);
  }

  consumeOil(amount: number): void {
    if (amount <= 0) return;
    this._oil = Math.max(0, this._oil - amount);
  }

  refillOil(amount: number): void {
    if (amount <= 0) return;
    this._oil = Math.min(this.maxOil, this._oil + amount);
  }

  updateCooldowns(dt: number): void {
    this._flashCooldown = Math.max(0, this._flashCooldown - dt);
  }

  getBeamLength(): number {
    if (this._oil <= 0) return 260;
    return this._focusing ? 430 : 300;
  }

  getBeamHalfAngle(): number {
    return this._focusing ? 0.13 : 0.3;
  }

  getBeamPower(): number {
    if (this._oil <= 0) return 0.4;
    return this._focusing ? 2.2 : 1;
  }

  isPointInBeam(x: number, y: number, radius: number): boolean {
    const dist = distance(this.x, this.y, x, y);
    if (dist - radius >= this.getBeamLength()) return false;
    const angle = angleTo(this.x, this.y, x, y);
    const spread = this.getBeamHalfAngle() + Math.atan2(radius, Math.max(dist, 1));
    return Math.abs(angleDiff(angle, this._beamAngle)) < spread;
  }

  getLampIntensity(isGameOver: boolean, time: number): number {
    if (isGameOver) return 0.15;
    if (this._oil <= 0) return 0.4;
    if (this._oil < 15) return 0.75 + 0.25 * Math.sin(time * 25);
    return this._focusing ? 1.15 : 1;
  }

  canFlash(): boolean {
    return this._flashCooldown <= 0 && this._oil >= FLASH_COST;
  }

  flash(): boolean {
    if (!this.canFlash()) return false;
    this._oil -= FLASH_COST;
    this._flashCooldown = FLASH_COOLDOWN;
    this.events.emit('flash', { x: this.x, y: this.y, radius: FLASH_RADIUS });
    return true;
  }

  damage(amount: number): void {
    if (amount <= 0) return;
    this._hp = Math.max(0, this._hp - amount);
    this.events.emit('hurt', { amount });
  }

  repair(amount: number): void {
    if (amount <= 0) return;
    this._hp = Math.min(this.maxHp, this._hp + amount);
  }
}