import { GameManager } from '../GameManager';
import { angleDiff, clamp } from '../utils/MathUtils';
import type { Player } from '../model/Player';

export const FLASH_COST = 20;
export const FLASH_COOLDOWN = 5;
export const FLASH_RADIUS = 220;

export class PlayerService {
  rotateBeam(player: Player, targetAngle: number, dt: number): void {
    const maxStep = (player.focusing ? 2.2 : 3.6) * dt;
    const diff = angleDiff(targetAngle, player.beamAngle);
    player.beamAngle += clamp(diff, -maxStep, maxStep);
  }

  drainOil(player: Player, dt: number): void {
    const rate = player.focusing ? 3 : 1;
    this.consumeOil(player, rate * dt);
  }

  consumeOil(player: Player, amount: number): void {
    const mainUsed = Math.min(player.oil, amount);
    player.oil -= mainUsed;
    // Only the demand left after emptying the main tank uses the slower reserve.
    player.barrelOil = Math.max(0, player.barrelOil - (amount - mainUsed) / 2);
  }

  updateCooldowns(player: Player, dt: number): void {
    player.flashCooldown = Math.max(0, player.flashCooldown - dt);
  }

  getBeamLength(player: Player): number {
    if (player.availableOil <= 0) return 260;
    return player.focusing ? 430 : 300;
  }

  getBeamHalfAngle(player: Player): number {
    return player.focusing ? 0.13 : 0.3;
  }

  getBeamPower(player: Player): number {
    if (player.availableOil <= 0) return 0.4;
    return player.focusing ? 2.2 : 1;
  }

  canFlash(player: Player): boolean {
    return player.flashCooldown <= 0 && player.availableOil >= FLASH_COST;
  }

  flash(player: Player): void {
    this.consumeOil(player, FLASH_COST);
    player.flashCooldown = FLASH_COOLDOWN;
    GameManager.instance.events.emit('flash', { x: player.x, y: player.y, radius: FLASH_RADIUS });
  }

  damage(player: Player, amount: number): void {
    player.hp = Math.max(0, player.hp - amount);
    GameManager.instance.events.emit('hurt', { amount });
  }

  refillOil(player: Player, amount: number): void {
    const total = player.oil + amount;
    player.oil = Math.min(player.maxOil, total);
    player.barrelOil += Math.max(0, total - player.maxOil);
  }

  repair(player: Player, amount: number): void {
    player.hp = Math.min(player.maxHp, player.hp + amount);
  }

  isDead(player: Player): boolean {
    return player.hp <= 0;
  }
}
