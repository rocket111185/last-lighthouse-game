import type { EventBus } from '../EventBus';
import { angleDiff, clamp } from '../lib/math';
import type { Player } from '../model/Player';

export const FLASH_COST = 20;
export const FLASH_COOLDOWN = 5;
export const FLASH_RADIUS = 220;

export class PlayerService {
  constructor(private readonly events: EventBus) {}

  rotateBeam(player: Player, targetAngle: number, dt: number): void {
    const maxStep = (player.focusing ? 2.2 : 3.6) * dt;
    const diff = angleDiff(targetAngle, player.beamAngle);
    player.beamAngle += clamp(diff, -maxStep, maxStep);
  }

  drainOil(player: Player, dt: number): void {
    const rate = player.focusing ? 3 : 1;
    player.oil = Math.max(0, player.oil - rate * dt);
  }

  updateCooldowns(player: Player, dt: number): void {
    player.flashCooldown = Math.max(0, player.flashCooldown - dt);
  }

  getBeamLength(player: Player): number {
    if (player.oil <= 0) return 260;
    return player.focusing ? 430 : 300;
  }

  getBeamHalfAngle(player: Player): number {
    return player.focusing ? 0.13 : 0.3;
  }

  getBeamPower(player: Player): number {
    if (player.oil <= 0) return 0.4;
    return player.focusing ? 2.2 : 1;
  }

  canFlash(player: Player): boolean {
    return player.flashCooldown <= 0 && player.oil >= FLASH_COST;
  }

  flash(player: Player): void {
    player.oil -= FLASH_COST;
    player.flashCooldown = FLASH_COOLDOWN;
    this.events.emit('flash', { x: player.x, y: player.y, radius: FLASH_RADIUS });
  }

  damage(player: Player, amount: number): void {
    player.hp = Math.max(0, player.hp - amount);
    this.events.emit('hurt', { amount });
  }

  refillOil(player: Player, amount: number): void {
    player.oil = Math.min(player.maxOil, player.oil + amount);
  }

  repair(player: Player, amount: number): void {
    player.hp = Math.min(player.maxHp, player.hp + amount);
  }

  isDead(player: Player): boolean {
    return player.hp <= 0;
  }
}
