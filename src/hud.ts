import { CENTER_X, CENTER_Y, HEIGHT, WIDTH } from './config';
import type { HighScore } from './HighScoreStore';
import { isTouchDevice } from './lib/device';
import { formatDate, formatScore } from './lib/format';
import { FLASH_COOLDOWN, FLASH_COST, type Player } from './Player';
import type { GameState } from './types';

/** Everything the HUD needs to know for one frame. */
export interface HudView {
  state: GameState;
  time: number;
  score: number;
  wave: number;
  kills: number;
  player: Player;
  best: HighScore | null;
  newRecord: boolean;
  canRestart: boolean;
  muted: boolean;
  banner: { text: string; time: number };
  debugLines: string[] | null;
}

/** Everything drawn on top of the scene: status bars, banners, menus and the debug panel. */
export function drawHud(ctx: CanvasRenderingContext2D, view: HudView): void {
  if (view.state !== 'menu') drawStatus(ctx, view);
  if (view.banner.time > 0 && (view.state === 'playing' || view.state === 'waveBreak')) {
    ctx.globalAlpha = Math.min(1, view.banner.time * 2);
    drawText(ctx, view.banner.text, CENTER_X, 140, 30, '#ffe6a8', 'center', 'bold');
    ctx.globalAlpha = 1;
  }
  if (view.state === 'menu') drawMenu(ctx, view);
  if (view.state === 'paused') drawPause(ctx);
  if (view.state === 'gameOver') drawGameOver(ctx, view);
  if (view.debugLines) drawDebug(ctx, view.debugLines);
}

function drawStatus(ctx: CanvasRenderingContext2D, view: HudView): void {
  const { player } = view;
  drawBar(ctx, 20, 20, player.hp / player.maxHp, '#ff6b6b', `Маяк ${Math.ceil(player.hp)}`);
  drawBar(ctx, 20, 42, player.oil / player.maxOil, '#ffcf6b', `Олива ${Math.floor(player.oil)}`);
  const flashReady = 1 - player.flashCooldown / FLASH_COOLDOWN;
  const canAfford = player.oil >= FLASH_COST;
  const flashLabel = flashReady >= 1 && canAfford ? 'Спалах готовий' : 'Спалах';
  drawBar(ctx, 20, 64, flashReady, canAfford ? '#e8f1ff' : '#5c6470', flashLabel);

  drawText(ctx, formatScore(view.score), WIDTH - 20, 30, 26, '#ffe6a8', 'right', 'bold');
  drawText(ctx, `Хвиля ${view.wave}`, WIDTH - 20, 58, 15, '#cfd8e3', 'right');
  if (view.best) {
    drawText(ctx, `Рекорд ${formatScore(view.best.score)}`, WIDTH - 20, 80, 13, '#8995a5', 'right');
  }
  if (view.muted) drawText(ctx, 'звук вимкнено (M)', WIDTH - 20, HEIGHT - 20, 12, '#8995a5', 'right');
}

function drawMenu(ctx: CanvasRenderingContext2D, view: HudView): void {
  ctx.fillStyle = 'rgba(2, 6, 12, 0.45)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawText(ctx, 'ОСТАННІЙ МАЯК', CENTER_X, 130, 54, '#ffe6a8', 'center', 'bold');
  drawText(ctx, 'Не підпускай привидів до острова', CENTER_X, 180, 18, '#cfd8e3');
  if (isTouchDevice()) {
    drawText(ctx, 'Для гри потрібні миша і клавіатура', CENTER_X, 212, 14, '#ff9f9f');
  }

  const lines = [
    'Миша — повертати промінь',
    'Затиснута ліва кнопка — вузький далекий промінь (витрачає більше оливи)',
    'Пробіл або права кнопка — спалах навколо маяка',
    'Лови світлом бочки з оливою і гаси сирен, поки вони не випили всю оливу',
    'P — пауза   ·   M — звук',
  ];
  lines.forEach((line, i) => drawText(ctx, line, CENTER_X, 404 + i * 26, 15, '#9fb0c4'));

  if (Math.sin(view.time * 4) > -0.3) {
    drawText(ctx, 'Enter або клік — почати', CENTER_X, 556, 20, '#ffffff', 'center', 'bold');
  }
  if (view.best) {
    const { score, wave, savedAt } = view.best;
    const label = `Рекорд: ${formatScore(score)} (хвиля ${wave}, ${formatDate(savedAt)})`;
    drawText(ctx, label, CENTER_X, 600, 13, '#8995a5');
  }
}

function drawPause(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(2, 6, 12, 0.55)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawText(ctx, 'ПАУЗА', CENTER_X, CENTER_Y - 90, 44, '#ffe6a8', 'center', 'bold');
  drawText(ctx, 'P — продовжити', CENTER_X, CENTER_Y + 90, 18, '#cfd8e3');
}

function drawGameOver(ctx: CanvasRenderingContext2D, view: HudView): void {
  ctx.fillStyle = 'rgba(2, 6, 12, 0.6)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawText(ctx, 'МАЯК ЗГАС', CENTER_X, 150, 50, '#ff9f8f', 'center', 'bold');
  const summary = `Рахунок ${formatScore(view.score)}   ·   хвиля ${view.wave}   ·   розвіяно ${view.kills}`;
  drawText(ctx, summary, CENTER_X, 210, 18, '#cfd8e3');
  if (view.newRecord) {
    drawText(ctx, 'Новий рекорд!', CENTER_X, 246, 20, '#ffe6a8', 'center', 'bold');
  } else if (view.best) {
    drawText(ctx, `Рекорд ${formatScore(view.best.score)} (хвиля ${view.best.wave})`, CENTER_X, 246, 15, '#8995a5');
  }
  if (view.canRestart) {
    drawText(ctx, 'Enter або клік — ще раз', CENTER_X, 470, 20, '#ffffff', 'center', 'bold');
  }
}

function drawDebug(ctx: CanvasRenderingContext2D, lines: string[]): void {
  const top = HEIGHT - 16 - lines.length * 18;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(12, top, 200, lines.length * 18 + 8);
  ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#7dff9a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, 22, top + 13 + i * 18));
}

function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, fraction: number, color: string, label: string): void {
  const width = 180;
  const height = 12;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * Math.max(0, fraction), height);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  drawText(ctx, label, x + width + 10, y + height / 2, 12, '#cfd8e3', 'left');
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'center',
  weight = 'normal',
): void {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
