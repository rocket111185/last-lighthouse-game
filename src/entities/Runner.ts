import type { Player } from '../Player';
import { Enemy } from './Enemy';

export class Runner extends Enemy {
  readonly damage = 6;
  readonly scoreValue = 15;
  readonly color = '#b7ff7f';
  private phase = Math.random() * Math.PI * 2;

  constructor(x: number, y: number) {
    super(x, y, 10, 82, 0.55);
  }

  protected override move(dt: number, player: Player): void {
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.phase += dt * 5;
    const swerve = Math.sin(this.phase) * 0.9;
    this.vx = Math.cos(angle + swerve) * this.speed;
    this.vy = Math.sin(angle + swerve) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.drawGhost(ctx, 110, 0.22);
  }
}