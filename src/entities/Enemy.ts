import type { FlashEvent } from "../EventBus";
import type { Game } from "../Game";
import { Utils } from "../Utils";
import { LivingEntity } from "./LivingEntity";

export abstract class Enemy extends LivingEntity {
  damage = 10;
  scoreValue = 10;
  color = "#ffffff";
  stunTimer = 0;

  protected animDivisor = 160;
  protected eyeScale = 0.18;

  constructor(
    x: number,
    y: number,
    radius: number,
    speed: number,
    hp: number,
    protected readonly game: Game,
  ) {
    super(x, y, radius, speed, hp);
    this.game.events.on("flash", this.onFlash);
  }

  update(dt: number): void {
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      return;
    }
    super.update(dt);
  }

  move(dt: number): void {
    const player = this.game.player;
    this.steerTowards(player.x, player.y);
    super.move(dt);
  }

  protected onFlash = (event: FlashEvent): void => {
    if (
      Utils.distance(this.x, this.y, event.x, event.y) >
      event.radius + this.radius
    )
      return;
    this.stunTimer = 1.2;
    this.game.spawnParticles(this.x, this.y, "#ffffff", 3);
    this.takeDamage(1.5);
  };

  protected onDeath(): void {
    this.game.addScore(this.scoreValue);
    this.game.spawnParticles(this.x, this.y, this.color, 16);
    this.game.playSound("kill");
  }

  destroy(): void {
    this.game.events.off("flash", this.onFlash);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const r = this.radius;
    const alpha = 0.35 + 0.65 * (this.hp / this.maxHp);
    const time = performance.now() / this.animDivisor;

    const glow = ctx.createRadialGradient(
      this.x,
      this.y,
      0,
      this.x,
      this.y,
      r * 2.4,
    );
    glow.addColorStop(0, Utils.hexToRgba(this.color, 0.35 * alpha));
    glow.addColorStop(1, Utils.hexToRgba(this.color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    const flicker = this.lit && Math.sin(time * 6) > 0;
    ctx.fillStyle = flicker ? "#ffffff" : Utils.hexToRgba(this.color, alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, Math.PI, 0);
    for (let i = 0; i <= 4; i++) {
      const tx = this.x + r - (i * 2 * r) / 4;
      const ty = this.y + r * 0.9 + Math.sin(time + i * 1.7) * r * 0.18;
      ctx.lineTo(tx, ty);
    }
    ctx.closePath();
    ctx.fill();

    const eyeR = r * this.eyeScale;
    ctx.fillStyle = "#0b1a2e";
    ctx.beginPath();
    ctx.arc(this.x - r * 0.35, this.y - r * 0.1, eyeR, 0, Math.PI * 2);
    ctx.moveTo(this.x + r * 0.35 + eyeR, this.y - r * 0.1);
    ctx.arc(this.x + r * 0.35, this.y - r * 0.1, eyeR, 0, Math.PI * 2);
    ctx.fill();

    this.drawExtra(ctx);
  }

  protected drawExtra(_ctx: CanvasRenderingContext2D): void {}
}
