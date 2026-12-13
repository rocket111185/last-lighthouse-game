import { MovingEntity } from "./MovingEntity";

export abstract class LivingEntity extends MovingEntity {
  hp: number;
  maxHp: number;
  lit = false;
  damage = 0;
  color = "#ffffff";

  constructor(x: number, y: number, radius: number, speed: number, hp: number) {
    super(x, y, radius, speed);
    this.hp = hp;
    this.maxHp = hp;
  }

  takeDamage(amount: number): void {
    if (this.dead) return;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.onDeath();
    }
  }

  protected onDeath(): void {}

  destroy(): void {}

  readonly isHostile: boolean = true;
  readonly damagesIsland: boolean = true;

  onOutOfBounds(_width: number): void {}
}
