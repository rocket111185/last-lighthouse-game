import type { EventBus, FlashEvent } from '../EventBus';
import type { Player } from '../model/Player';
import { distance } from '../utils/math';

export interface EnemyContext {
  readonly events: EventBus;
  readonly player: Player;
  addScore(points: number): void;
  spawnParticles(x: number, y: number, color: string, count: number): void;
  playSound(name: string): void;
}

export abstract class Enemy {
  abstract readonly damage: number;
  abstract readonly scoreValue: number;
  abstract readonly color: string;

  hp: number;
  readonly maxHp: number;
  lit = false;
  dead = false;
  stunTimer = 0;

  private unsubscribeFlash: (() => void) | null = null;

  constructor(
    public x: number,
    public y: number,
    public readonly radius: number,
    hp: number,
    protected readonly context: EnemyContext,
  ) {
    this.hp = hp;
    this.maxHp = hp;
    this.unsubscribeFlash = this.context.events.on('flash', this.onFlash);
  }

  takeDamage(amount: number): void {
    if (this.dead) return;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.destroy();
      this.onDeath();
    }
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
    this.act(dt);
  }

  protected abstract act(dt: number): void;

  abstract draw(ctx: CanvasRenderingContext2D): void;

  protected moveTowards(targetX: number, targetY: number, speed: number, dt: number): void {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return;
    this.x += (dx / dist) * speed * dt;
    this.y += (dy / dist) * speed * dt;
  }

  protected onFlash = (event: FlashEvent): void => {
    if (this.dead) return;
    if (distance(this.x, this.y, event.x, event.y) > event.radius + this.radius) return;
    this.stunTimer = 1.2;
    this.context.spawnParticles(this.x, this.y, '#ffffff', 3);
    this.takeDamage(1.5);
  };

  protected onDeath(): void {
    this.context.addScore(this.scoreValue);
    this.context.spawnParticles(this.x, this.y, this.color, 16);
    this.context.playSound('kill');
  }
}