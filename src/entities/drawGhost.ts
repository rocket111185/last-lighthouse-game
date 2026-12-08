import { Utils } from '../Utils';

export interface GhostLook {
  color: string;
  /** How fast the tail waves: milliseconds per animation step. */
  tailPeriod: number;
  /** Eye radius relative to the body radius. */
  eyeSize: number;
}

export interface GhostShape {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  lit: boolean;
}

export function drawGhost(ctx: CanvasRenderingContext2D, ghost: GhostShape, look: GhostLook): void {
  const { x, y, radius: r } = ghost;
  const alpha = 0.35 + 0.65 * (ghost.hp / ghost.maxHp);
  const time = performance.now() / look.tailPeriod;

  // glow
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  glow.addColorStop(0, Utils.hexToRgba(look.color, 0.35 * alpha));
  glow.addColorStop(1, Utils.hexToRgba(look.color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // body with a wavy tail
  const flicker = ghost.lit && Math.sin(time * 6) > 0;
  ctx.fillStyle = flicker ? '#ffffff' : Utils.hexToRgba(look.color, alpha);
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, 0);
  for (let i = 0; i <= 4; i++) {
    const tx = x + r - (i * 2 * r) / 4;
    const ty = y + r * 0.9 + Math.sin(time + i * 1.7) * r * 0.18;
    ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fill();

  // eyes
  const eye = r * look.eyeSize;
  ctx.fillStyle = '#0b1a2e';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.1, eye, 0, Math.PI * 2);
  ctx.moveTo(x + r * 0.35 + eye, y - r * 0.1);
  ctx.arc(x + r * 0.35, y - r * 0.1, eye, 0, Math.PI * 2);
  ctx.fill();
}
