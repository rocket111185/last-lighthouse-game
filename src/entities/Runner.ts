import { GameManager } from '../GameManager';
import { Enemy } from './Enemy';

export class Runner extends Enemy {
  damage = 6;
  scoreValue = 15;
  color = '#b7ff7f';
  protected override eyeRadius = 0.22;
  protected override animationPeriod = 110;
  private phase = Math.random() * Math.PI * 2;

  constructor(x: number, y: number) {
    super(x, y, 10, 82, 0.55);
  }

  // runners zigzag on their way to the island
  override move(dt: number): void {
    const player = GameManager.instance.player;
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.phase += dt * 5;
    const swerve = Math.sin(this.phase) * 0.9;
    this.vx = Math.cos(angle + swerve) * this.speed;
    this.vy = Math.sin(angle + swerve) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}
