import type { FlashEvent } from '../EventBus';
import { GameManager } from '../GameManager';
import { Utils } from '../Utils';
import { LivingEntity } from './LivingEntity';

export abstract class Enemy extends LivingEntity {
  damage = 10;
  scoreValue = 10;
  color = '#ffffff';
  stunTimer = 0;
  private unsubscribeFlash: (() => void) | null = null;

  constructor(x: number, y: number, radius: number, speed: number, hp: number) {
    super(x, y, radius, speed, hp);
    this.unsubscribeFlash = GameManager.instance.events.on('flash', this.onFlash);
  }

  override takeDamage(amount: number): void {
    super.takeDamage(amount);
    if (this.dead) this.destroy();
  }

  destroy(): void {
    this.unsubscribeFlash?.();
    this.unsubscribeFlash = null;
  }

  update(dt: number): void {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    super.update(dt);
  }

  move(dt: number): void {
    const player = GameManager.instance.player;
    this.steerTowards(player.x, player.y);
    super.move(dt);
  }

  protected onFlash = (event: FlashEvent): void => {
    if (this.dead) return;
    if (Utils.distance(this.x, this.y, event.x, event.y) > event.radius + this.radius) return;
    this.stunTimer = 1.2;
    GameManager.instance.game.spawnParticles(this.x, this.y, '#ffffff', 3);
    this.takeDamage(1.5);
  };

  protected onDeath(): void {
    GameManager.instance.addScore(this.scoreValue);
    GameManager.instance.game.spawnParticles(this.x, this.y, this.color, 16);
    GameManager.instance.game.playSound('kill');
  }
}