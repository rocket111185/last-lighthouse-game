import type { World } from '../World';
import { Ghost } from './Ghost';

export class Runner extends Ghost {
  damage = 6;
  scoreValue = 15;
  color = '#b7ff7f';
  protected override animationPeriod = 110;
  protected override eyeSize = 0.22;
  private phase = Math.random() * Math.PI * 2;

  constructor(world: World, x: number, y: number) {
    super(world, x, y, 10, 82, 0.55);
  }

  // runners zigzag on their way to the island
  override move(dt: number): void {
    const player = this.world.player;
    const angle = Math.atan2(player.y - this.y, player.x - this.x);
    this.phase += dt * 5;
    const swerve = Math.sin(this.phase) * 0.9;
    this.vx = Math.cos(angle + swerve) * this.speed;
    this.vy = Math.sin(angle + swerve) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}
