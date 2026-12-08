import { hexToRgba } from '../lib/color';
import type { Enemy } from './Enemy';

/** How an enemy is drawn. */
export type Look = (ctx: CanvasRenderingContext2D, enemy: Enemy) => void;

export interface GhostStyle {
  /** How fast the tail waves: milliseconds per animation step. */
  tailPeriod: number;
  /** Eye radius relative to the body radius. */
  eyeSize: number;
}

export function ghost(style: GhostStyle): Look {
  return (ctx, enemy) => drawGhost(ctx, enemy, style);
}

export function angryGhost(style: GhostStyle): Look {
  return (ctx, enemy) => {
    drawGhost(ctx, enemy, style);
    const { x, y, radius: r } = enemy;
    ctx.strokeStyle = '#0b1a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y - r * 0.45);
    ctx.lineTo(x - r * 0.15, y - r * 0.3);
    ctx.moveTo(x + r * 0.6, y - r * 0.45);
    ctx.lineTo(x + r * 0.15, y - r * 0.3);
    ctx.stroke();
  };
}

export const siren: Look = (ctx, enemy) => {
  const { x, y, radius: r, color } = enemy;
  const alpha = 0.4 + 0.6 * (enemy.hp / enemy.maxHp);

  // song rings
  for (let i = 0; i < 2; i++) {
    const pulse = ((enemy.age + i * 0.6) % 1.2) / 1.2;
    ctx.strokeStyle = hexToRgba(color, 0.45 * (1 - pulse));
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r + pulse * 46, 0, Math.PI * 2);
    ctx.stroke();
  }

  // body
  const flicker = enemy.lit && Math.sin(performance.now() / 27) > 0;
  ctx.fillStyle = flicker ? '#ffffff' : hexToRgba(color, alpha);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // closed eyes and a singing mouth
  ctx.strokeStyle = '#0b1a2e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.15, r * 0.18, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.moveTo(x + r * 0.53, y - r * 0.15);
  ctx.arc(x + r * 0.35, y - r * 0.15, r * 0.18, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#0b1a2e';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.4, r * 0.16, r * (0.12 + 0.08 * Math.sin(enemy.age * 8)), 0, 0, Math.PI * 2);
  ctx.fill();
};

function drawGhost(ctx: CanvasRenderingContext2D, enemy: Enemy, style: GhostStyle): void {
  const { x, y, radius: r, color } = enemy;
  const alpha = 0.35 + 0.65 * (enemy.hp / enemy.maxHp);
  const time = performance.now() / style.tailPeriod;

  // glow
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  glow.addColorStop(0, hexToRgba(color, 0.35 * alpha));
  glow.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // body with a wavy tail
  const flicker = enemy.lit && Math.sin(time * 6) > 0;
  ctx.fillStyle = flicker ? '#ffffff' : hexToRgba(color, alpha);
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
  const eye = r * style.eyeSize;
  ctx.fillStyle = '#0b1a2e';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.1, eye, 0, Math.PI * 2);
  ctx.moveTo(x + r * 0.35 + eye, y - r * 0.1);
  ctx.arc(x + r * 0.35, y - r * 0.1, eye, 0, Math.PI * 2);
  ctx.fill();
}
