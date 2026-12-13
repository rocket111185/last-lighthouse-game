import type { FlashEvent } from '../EventBus';
import { Utils } from '../Utils';
import type { World } from '../World';
import { LivingEntity } from './LivingEntity';

export abstract class Enemy extends LivingEntity {
  damage = 10;
  scoreValue = 10;
  color = '#ffffff';
  /** Whether the enemy hurts the lighthouse when it reaches the island. */
  harmsIsland = true;
  stunTimer = 0;

  constructor(
    protected readonly world: World,
    x: number,
    y: number,
    radius: number,
    speed: number,
    hp: number,
  ) {
    super(x, y, radius, speed, hp);
  }

  update(dt: number): void {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    super.update(dt);
  }

  move(dt: number): void {
    const player = this.world.player;
    this.steerTowards(player.x, player.y);
    super.move(dt);
  }

  /** Called by the game for every living enemy when the lighthouse flashes. */
  hitByFlash(event: FlashEvent): void {
    if (Utils.distance(this.x, this.y, event.x, event.y) > event.radius + this.radius) return;
    this.stunTimer = 1.2;
    this.world.spawnParticles(this.x, this.y, '#ffffff', 3);
    this.takeDamage(1.5);
  }

  protected onDeath(): void {
    this.world.addKill(this.scoreValue);
    this.world.spawnParticles(this.x, this.y, this.color, 16);
    this.world.playSound('kill');
  }
}
