import type { Game } from "../Game";
import { Enemy } from "./Enemy";

export class Runner extends Enemy {
  damage = 6;
  scoreValue = 15;
  color = "#b7ff7f";
  protected override animDivisor = 110;
  protected override eyeScale = 0.22;
  private phase = Math.random() * Math.PI * 2;

  constructor(x: number, y: number, game: Game) {
    super(x, y, 10, 82, 0.55, game);
  }

  override move(dt: number): void {
    const player = this.game.player;
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.phase += dt * 5;
    const swerve = Math.sin(this.phase) * 0.9;
    this.vx = Math.cos(angle + swerve) * this.speed;
    this.vy = Math.sin(angle + swerve) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}
