import type { FlashEvent } from '../EventBus';
import { GameManager } from '../GameManager';
import { distance } from '../lib/math';
import type { EnemyKind } from './enemyKinds';

/**
 * One enemy. What it looks like, how it moves and how tough it is
 * comes from its kind, so a new enemy type is a new EnemyKind, not a new subclass.
 */
export class Enemy {
  hp: number;
  lit = false;
  dead = false;
  /** Seconds since the enemy appeared; drives animations. */
  age = 0;
  /** Free-running phase for movements that need one. */
  phase = Math.random() * Math.PI * 2;
  private stunTimer = 0;

  constructor(
    readonly kind: EnemyKind,
    public x: number,
    public y: number,
  ) {
    this.hp = kind.hp;
    GameManager.instance.events.on('flash', this.onFlash);
  }

  get radius(): number {
    return this.kind.radius;
  }

  get maxHp(): number {
    return this.kind.hp;
  }

  get color(): string {
    return this.kind.color;
  }

  get damage(): number {
    return this.kind.damage;
  }

  /** Must be called when the enemy leaves the game, otherwise the event bus keeps it alive. */
  dispose(): void {
    GameManager.instance.events.off('flash', this.onFlash);
  }

  update(dt: number): void {
    this.age += dt;
    const player = GameManager.instance.player;
    if (this.kind.oilDrain > 0) player.drainOil(this.kind.oilDrain * dt);
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    this.kind.movement(this, player, dt);
  }

  takeLight(amount: number): void {
    if (this.dead) return;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.onKilled();
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.kind.look(ctx, this);
  }

  private onFlash = (event: FlashEvent): void => {
    if (distance(this.x, this.y, event.x, event.y) > event.radius + this.radius) return;
    this.stunTimer = 1.2;
    GameManager.instance.game.spawnParticles(this.x, this.y, '#ffffff', 3);
    this.takeLight(1.5);
  };

  private onKilled(): void {
    GameManager.instance.addScore(this.kind.score);
    GameManager.instance.game.spawnParticles(this.x, this.y, this.color, 16);
    GameManager.instance.game.playSound('kill');
  }
}
