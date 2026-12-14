import { CENTER_X } from '../config';
import { GameManager } from '../GameManager';
import { distance } from '../utils/MathUtils';
import { Enemy } from './Enemy';
import { Kraken } from './Kraken';
import { Siren } from './Siren';

// Floating supplies are collected by the beam and never block wave completion.
export abstract class DriftingPickup extends Enemy {
  private static readonly CORRUPTION_DELAY = 5;

  damage = 0;
  scoreValue = 0;
  protected bob = Math.random() * Math.PI * 2;
  private readonly direction: number;

  private corruptionTimer = DriftingPickup.CORRUPTION_DELAY;
  private chasingEnemy: Enemy | null = null;

  constructor(x: number, y: number) {
    super(x, y, 12, 18, 0.6);
    this.direction = x < CENTER_X ? 1 : -1;
  }

  override update(dt: number): void {
    super.update(dt);
    if (this.dead) return;

    if (this.corruptionTimer > 0) {
      this.corruptionTimer = Math.max(0, this.corruptionTimer - dt);
      return;
    }

    // Timer expired: acquire (or re-acquire if killed) the closest standard enemy
    if (!this.chasingEnemy || this.chasingEnemy.dead) {
      this.chasingEnemy = this.findClosestEnemy();
      if (this.chasingEnemy) {
        this.chasingEnemy.chaseTarget = this;
      }
    }

    if (!this.chasingEnemy) return;

    const hitDist = this.radius + this.chasingEnemy.radius;
    if (distance(this.x, this.y, this.chasingEnemy.x, this.chasingEnemy.y) <= hitDist) {
      this.transformIntoKraken(this.chasingEnemy);
    }
  }

  override move(dt: number): void {
    this.bob += dt * 2;
    this.vx = this.direction * this.speed;
    this.vy = Math.sin(this.bob) * 10;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  override dispose(): void {
    if (this.chasingEnemy) {
      this.chasingEnemy.chaseTarget = null;
      this.chasingEnemy = null;
    }
    super.dispose();
  }

  protected drawCollectionProgress(ctx: CanvasRenderingContext2D): void {
    const progress = 1 - this.hp / this.maxHp;
    if (progress > 0) {
      ctx.strokeStyle = '#ffcf6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 19, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.stroke();
    }

    this.drawCorruptionTimer(ctx);
  }

  private drawCorruptionTimer(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.font = 'bold 11px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    if (this.corruptionTimer > 0) {
      ctx.fillStyle = this.corruptionTimer <= 1.5 ? '#ff6b6b' : '#cfd8e3';
      ctx.fillText(`${this.corruptionTimer.toFixed(1)}s`, this.x, this.y - 22);
    } else {
      ctx.fillStyle = '#c084fc';
      ctx.fillText('!', this.x, this.y - 22);
    }

    ctx.restore();
  }

  private findClosestEnemy(): Enemy | null {
    const entities = GameManager.instance.game.entities;
    let closest: Enemy | null = null;
    let bestDist = Infinity;

    for (const entity of entities) {
      if (
        entity.dead ||
        entity instanceof DriftingPickup ||
        entity instanceof Siren ||
        entity instanceof Kraken
      ) {
        continue;
      }

      const d = distance(this.x, this.y, entity.x, entity.y);
      if (d < bestDist) {
        bestDist = d;
        closest = entity;
      }
    }

    return closest;
  }

  private transformIntoKraken(host: Enemy): void {
    const gm = GameManager.instance;

    host.chaseTarget = null;
    this.chasingEnemy = null;
    host.dispose();
    this.dispose();

    const kraken = new Kraken(this.x, this.y);
    gm.game.entities.push(kraken);
    gm.game.spawnParticles(this.x, this.y, '#9b4dff', 26);
    gm.game.shake(5, 0.25);
    gm.game.playSound('kill');
  }
}
