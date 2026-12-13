import { CENTER_X, CENTER_Y } from "../config";
import type { EventBus } from "../EventBus";
import { Utils } from "../Utils";

export const FLASH_COST = 20;
export const FLASH_COOLDOWN = 5;
export const FLASH_RADIUS = 220;

export class Player {
  x = CENTER_X;
  y = CENTER_Y;
  hp = 100;
  maxHp = 100;
  oil = 100;
  maxOil = 100;
  beamAngle = -Math.PI / 2;
  focusing = false;
  flashCooldown = 0;

  constructor(private readonly events: EventBus) {}

  rotateBeam(targetAngle: number, dt: number): void {
    const maxStep = (this.focusing ? 2.2 : 3.6) * dt;
    const diff = Utils.angleDiff(targetAngle, this.beamAngle);
    this.beamAngle += Utils.clamp(diff, -maxStep, maxStep);
  }

  drainOil(dt: number): void {
    const rate = this.focusing ? 3 : 1;
    this.consumeOil(rate * dt);
  }

  consumeOil(amount: number): void {
    this.oil = Math.max(0, this.oil - amount);
  }

  updateCooldowns(dt: number): void {
    this.flashCooldown = Math.max(0, this.flashCooldown - dt);
  }

  getBeamLength(): number {
    if (this.oil <= 0) return 260;
    return this.focusing ? 430 : 300;
  }

  getBeamHalfAngle(): number {
    return this.focusing ? 0.13 : 0.3;
  }

  getBeamPower(): number {
    if (this.oil <= 0) return 0.4;
    return this.focusing ? 2.2 : 1;
  }

  canFlash(): boolean {
    return this.flashCooldown <= 0 && this.oil >= FLASH_COST;
  }

  flash(): void {
    this.consumeOil(FLASH_COST);
    this.flashCooldown = FLASH_COOLDOWN;
    this.events.emit("flash", {
      x: this.x,
      y: this.y,
      radius: FLASH_RADIUS,
    });
  }

  damage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
    this.events.emit("hurt", { amount });
  }

  refillOil(amount: number): void {
    this.oil = Math.min(this.maxOil, this.oil + amount);
  }

  repair(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  isDead(): boolean {
    return this.hp <= 0;
  }
}
