import type { Enemy } from './Enemy';

export interface Target {
  readonly x: number;
  readonly y: number;
}

/** How an enemy moves each frame. */
export type Movement = (enemy: Enemy, target: Target, dt: number) => void;

/** Straight to the target. */
export const chase: Movement = (enemy, target, dt) => {
  const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
  enemy.x += Math.cos(angle) * enemy.kind.speed * dt;
  enemy.y += Math.sin(angle) * enemy.kind.speed * dt;
};

/** To the target, swerving left and right. */
export const zigzag: Movement = (enemy, target, dt) => {
  enemy.phase += dt * 5;
  const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x) + Math.sin(enemy.phase) * 0.9;
  enemy.x += Math.cos(angle) * enemy.kind.speed * dt;
  enemy.y += Math.sin(angle) * enemy.kind.speed * dt;
};

/** To the target, at half speed while lit. */
export const pushThroughLight: Movement = (enemy, target, dt) => {
  chase(enemy, target, enemy.lit ? dt * 0.5 : dt);
};

/** Stays where it surfaced. */
export const stayPut: Movement = () => {};
