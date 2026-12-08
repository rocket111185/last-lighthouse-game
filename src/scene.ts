import { CENTER_X, CENTER_Y, HEIGHT, ISLAND_RADIUS, WIDTH } from './config';

const ROCKS: [number, number, number][] = [
  [-26, -14, 12],
  [22, -22, 10],
  [27, 13, 13],
  [-18, 24, 11],
  [4, 29, 9],
  [-33, 7, 8],
];

export function drawSea(ctx: CanvasRenderingContext2D, time: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#0c1d33');
  gradient.addColorStop(1, '#050d19');
  ctx.fillStyle = gradient;
  ctx.fillRect(-20, -20, WIDTH + 40, HEIGHT + 40);

  ctx.strokeStyle = 'rgba(120, 170, 255, 0.07)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 16; row++) {
    const baseY = row * 42 + 12;
    ctx.beginPath();
    for (let x = -20; x <= WIDTH + 20; x += 24) {
      const y = baseY + Math.sin(x * 0.02 + time * 0.8 + row * 1.3) * 5;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export function drawBeam(
  ctx: CanvasRenderingContext2D,
  angle: number,
  length: number,
  halfAngle: number,
  intensity: number,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createRadialGradient(CENTER_X, CENTER_Y, 10, CENTER_X, CENTER_Y, length);
  beam.addColorStop(0, `rgba(255, 236, 170, ${0.45 * intensity})`);
  beam.addColorStop(0.7, `rgba(255, 236, 170, ${0.16 * intensity})`);
  beam.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(CENTER_X, CENTER_Y);
  ctx.arc(CENTER_X, CENTER_Y, length, angle - halfAngle, angle + halfAngle);
  ctx.closePath();
  ctx.fill();

  const halo = ctx.createRadialGradient(CENTER_X, CENTER_Y, 0, CENTER_X, CENTER_Y, 110);
  halo.addColorStop(0, `rgba(255, 214, 130, ${0.3 * intensity})`);
  halo.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawIsland(ctx: CanvasRenderingContext2D, intensity: number, time: number): void {
  ctx.strokeStyle = `rgba(200, 230, 255, ${0.14 + 0.06 * Math.sin(time * 2)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, ISLAND_RADIUS + 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#1b2029';
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, ISLAND_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#272e39';
  for (const [dx, dy, r] of ROCKS) {
    ctx.beginPath();
    ctx.arc(CENTER_X + dx, CENTER_Y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // the tower, seen from above
  ctx.fillStyle = '#e8e2d6';
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8352a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `rgba(255, 221, 140, ${0.35 + 0.65 * Math.min(1, intensity)})`;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, 8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawVignette(ctx: CanvasRenderingContext2D): void {
  const vignette = ctx.createRadialGradient(CENTER_X, CENTER_Y, 220, CENTER_X, CENTER_Y, 620);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}
