import { CENTER_X, CENTER_Y } from '../config';
import type { FlashEvent } from '../EventBus';
import { Utils } from '../Utils';

export const FLASH_COST = 20;
export const FLASH_COOLDOWN = 5;
export const FLASH_RADIUS = 220;

/** The lighthouse: its state and the rules that change it live together. */
export class Player {
  x = CENTER_X;
  y = CENTER_Y;
  readonly maxHp = 100;
  readonly maxOil = 100;
  beamAngle = -Math.PI / 2;
  focusing = false;
  flashCooldown = 0;
  private _hp = this.maxHp;
  private _oil = this.maxOil;

  get hp(): number {
    return this._hp;
  }

  get oil(): number {
    return this._oil;
  }

  get isDead(): boolean {
    return this._hp <= 0;
  }

  get beamLength(): number {
    if (this._oil <= 0) return 260;
    return this.focusing ? 430 : 300;
  }

  get beamHalfAngle(): number {
    return this.focusing ? 0.13 : 0.3;
  }

  get beamPower(): number {
    if (this._oil <= 0) return 0.4;
    return this.focusing ? 2.2 : 1;
  }

  get canFlash(): boolean {
    return this.flashCooldown <= 0 && this._oil >= FLASH_COST;
  }

  /** The only way to change the oil level: it always stays within 0..maxOil. */
  changeOil(amount: number): void {
    this._oil = Utils.clamp(this._oil + amount, 0, this.maxOil);
  }

  /** The only way to change the health: it always stays within 0..maxHp. */
  changeHp(amount: number): void {
    this._hp = Utils.clamp(this._hp + amount, 0, this.maxHp);
  }

  /** Turns the beam, burns oil and ticks the flash cooldown. */
  update(targetAngle: number, dt: number): void {
    const maxStep = (this.focusing ? 2.2 : 3.6) * dt;
    const diff = Utils.angleDiff(targetAngle, this.beamAngle);
    this.beamAngle += Utils.clamp(diff, -maxStep, maxStep);
    this.changeOil(-(this.focusing ? 3 : 1) * dt);
    this.flashCooldown = Math.max(0, this.flashCooldown - dt);
  }

  /** Spends oil on a flash and returns where it happened. Check canFlash first. */
  flash(): FlashEvent {
    this.changeOil(-FLASH_COST);
    this.flashCooldown = FLASH_COOLDOWN;
    return { x: this.x, y: this.y, radius: FLASH_RADIUS };
  }
}
