export interface Movable {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Steerable extends Movable {
  speed: number;
}

export function applyVelocity(entity: Movable, dt: number): void {
  entity.x += entity.vx * dt;
  entity.y += entity.vy * dt;
}

export function steerTowards(entity: Steerable, targetX: number, targetY: number): void {
  const angle = Math.atan2(targetY - entity.y, targetX - entity.x);
  entity.vx = Math.cos(angle) * entity.speed;
  entity.vy = Math.sin(angle) * entity.speed;
}
