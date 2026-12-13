import { CENTER_X } from "../config";
import type { Game } from "../Game";
import { LivingEntity } from "./LivingEntity";

export class OilBarrel extends LivingEntity {
  readonly color = "#c8893a";
  private readonly direction: number;
  private bob = Math.random() * Math.PI * 2;

  constructor(
    x: number,
    y: number,
    private readonly game: Game,
  ) {
    super(x, y, 12, 36, 0.6);
    this.direction = x < CENTER_X ? 1 : -1;
  }

  override move(dt: number): void {
    this.bob += dt * 2;
    this.vx = this.direction * this.speed;
    this.vy = Math.sin(this.bob) * 10;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  protected override onDeath(): void {
    this.game.player.refillOil(25);
    this.game.spawnParticles(this.x, this.y, "#ffcf6b", 14);
    this.game.playSound("barrel");
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.sin(this.bob) * 0.25);
    ctx.fillStyle = this.lit ? "#e8b46a" : this.color;
    ctx.beginPath();
    ctx.roundRect(-9, -12, 18, 24, 4);
    ctx.fill();
    ctx.fillStyle = "#6b4520";
    ctx.fillRect(-9, -7, 18, 3);
    ctx.fillRect(-9, 4, 18, 3);
    ctx.restore();

    const progress = 1 - this.hp / this.maxHp;
    if (progress > 0) {
      ctx.strokeStyle = "#ffcf6b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        this.x,
        this.y,
        19,
        -Math.PI / 2,
        -Math.PI / 2 + progress * Math.PI * 2,
      );
      ctx.stroke();
    }
  }

  override readonly isHostile = false;
  override readonly damagesIsland = false;

  override onOutOfBounds(width: number): void {
    if (this.x < -40 || this.x > width + 40) {
      this.dead = true;
    }
  }
}
