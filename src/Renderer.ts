import { CENTER_X, CENTER_Y, HEIGHT, ISLAND_RADIUS, WIDTH } from './config';
import type { Enemy } from './entities/Enemy';
import type { OilBarrel } from './entities/OilBarrel';
import type { Particle } from './entities/Particle';
import type { HighScore } from './HighScoreStorage';
import { FLASH_COOLDOWN, FLASH_COST, type Player } from './model/Player';
import type { GameState } from './types';
import { isTouchDevice } from './utils/browser';
import { formatDate, formatScore } from './utils/format';
import { clamp, randomRange } from './utils/math';

const ROCKS: [number, number, number][] = [
  [-26, -14, 12],
  [22, -22, 10],
  [27, 13, 13],
  [-18, 24, 11],
  [4, 29, 9],
  [-33, 7, 8],
];

export interface FlashRing {
  x: number;
  y: number;
  radius: number;
  age: number;
}

export interface RenderSnapshot {
  state: GameState;
  player: Player;
  enemies: readonly Enemy[];
  barrels: readonly OilBarrel[];
  particles: readonly Particle[];
  flashRings: readonly FlashRing[];
  score: number;
  wave: number;
  kills: number;
  best: HighScore | null;
  newRecord: boolean;
  muted: boolean;
  time: number;
  gameOverTime: number;
  shakeTime: number;
  shakePower: number;
  screenFlash: number;
  bannerText: string;
  bannerTime: number;
  showDebug: boolean;
  fps: number;
  flashListeners: number;
  hurtListeners: number;
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');
    this.ctx = ctx;
  }

  render(view: RenderSnapshot): void {
    const ctx = this.ctx;
    const player = view.player;
    const inGame = view.state !== 'menu';

    ctx.save();
    if (view.shakeTime > 0) {
      ctx.translate(randomRange(-1, 1) * view.shakePower, randomRange(-1, 1) * view.shakePower);
    }
    this.drawSea(view.time);
    for (const b of view.barrels) b.draw(ctx);
    for (const e of view.enemies) e.draw(ctx);
    if (inGame) {
      const length = player.getBeamLength();
      const halfAngle = player.getBeamHalfAngle();
      this.drawBeam(player.beamAngle, length, halfAngle, this.getLampIntensity(view));
    } else {
      this.drawBeam(view.time * 0.6, 300, 0.3, 1);
    }
    this.drawIsland(view.time, inGame ? this.getLampIntensity(view) : 1);
    for (const p of view.particles) p.draw(ctx);
    this.drawFlashRings(view.flashRings);
    ctx.restore();

    this.drawVignette();
    if (view.screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 230, ${view.screenFlash * 0.35})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    if (inGame) this.drawHud(view);
    if (view.bannerTime > 0 && (view.state === 'playing' || view.state === 'wave-break')) {
      this.drawBanner(view.bannerText, view.bannerTime);
    }
    if (view.state === 'menu') this.drawMenu(view);
    if (view.state === 'paused') this.drawPause();
    if (view.state === 'gameover') this.drawGameOver(view);
    if (view.showDebug) this.drawDebug(view);
  }

  private getLampIntensity(view: RenderSnapshot): number {
    if (view.state === 'gameover') return 0.15;
    if (view.player.oil <= 0) return 0.4;
    if (view.player.oil < 15) return 0.75 + 0.25 * Math.sin(view.time * 25);
    return view.player.focusing ? 1.15 : 1;
  }

  private drawSea(time: number): void {
    const ctx = this.ctx;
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

  private drawBeam(angle: number, length: number, halfAngle: number, intensity: number): void {
    const ctx = this.ctx;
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

  private drawIsland(time: number, intensity: number): void {
    const ctx = this.ctx;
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

  private drawFlashRings(flashRings: readonly FlashRing[]): void {
    const ctx = this.ctx;
    for (const ring of flashRings) {
      const t = ring.age / 0.5;
      ctx.strokeStyle = `rgba(255, 250, 230, ${0.8 * (1 - t)})`;
      ctx.lineWidth = 6 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius * Math.min(1, t * 1.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawVignette(): void {
    const ctx = this.ctx;
    const vignette = ctx.createRadialGradient(CENTER_X, CENTER_Y, 220, CENTER_X, CENTER_Y, 620);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  private drawHud(view: RenderSnapshot): void {
    const player = view.player;
    this.drawBar(20, 20, player.hp / player.maxHp, '#ff6b6b', `Маяк ${Math.ceil(player.hp)}`);
    this.drawBar(20, 42, player.oil / player.maxOil, '#ffcf6b', `Олива ${Math.floor(player.oil)}`);
    const flashReady = 1 - player.flashCooldown / FLASH_COOLDOWN;
    const canAfford = player.oil >= FLASH_COST;
    const flashLabel = flashReady >= 1 && canAfford ? 'Спалах готовий' : 'Спалах';
    this.drawBar(20, 64, flashReady, canAfford ? '#e8f1ff' : '#5c6470', flashLabel);

    this.drawText(formatScore(view.score), WIDTH - 20, 30, 26, '#ffe6a8', 'right', 'bold');
    this.drawText(`Хвиля ${view.wave}`, WIDTH - 20, 58, 15, '#cfd8e3', 'right');
    if (view.best) {
      this.drawText(`Рекорд ${formatScore(view.best.score)}`, WIDTH - 20, 80, 13, '#8995a5', 'right');
    }
    if (view.muted) this.drawText('звук вимкнено (M)', WIDTH - 20, HEIGHT - 20, 12, '#8995a5', 'right');
  }

  private drawBar(x: number, y: number, fraction: number, color: string, label: string): void {
    const ctx = this.ctx;
    const width = 180;
    const height = 12;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width * clamp(fraction, 0, 1), height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
    this.drawText(label, x + width + 10, y + height / 2, 12, '#cfd8e3', 'left');
  }

  private drawText(
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    align: CanvasTextAlign = 'center',
    weight = 'normal',
  ): void {
    const ctx = this.ctx;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  }

  private drawBanner(text: string, timeLeft: number): void {
    const ctx = this.ctx;
    ctx.globalAlpha = Math.min(1, timeLeft * 2);
    this.drawText(text, CENTER_X, 140, 30, '#ffe6a8', 'center', 'bold');
    ctx.globalAlpha = 1;
  }

  private drawMenu(view: RenderSnapshot): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(2, 6, 12, 0.45)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawText('ОСТАННІЙ МАЯК', CENTER_X, 130, 54, '#ffe6a8', 'center', 'bold');
    this.drawText('Не підпускай привидів до острова', CENTER_X, 180, 18, '#cfd8e3');
    if (isTouchDevice()) {
      this.drawText('Для гри потрібні миша і клавіатура', CENTER_X, 212, 14, '#ff9f9f');
    }

    const lines = [
      'Миша — повертати промінь',
      'Затиснута ліва кнопка — вузький далекий промінь (витрачає більше оливи)',
      'Пробіл або права кнопка — спалах навколо маяка',
      'Лови світлом бочки з оливою і гаси сирен, поки вони не випили всю оливу',
      'P — пауза   ·   M — звук',
    ];
    lines.forEach((line, i) => this.drawText(line, CENTER_X, 404 + i * 26, 15, '#9fb0c4'));

    if (Math.sin(view.time * 4) > -0.3) {
      this.drawText('Enter або клік — почати', CENTER_X, 556, 20, '#ffffff', 'center', 'bold');
    }
    if (view.best) {
      const best = view.best;
      const label = `Рекорд: ${formatScore(best.score)} (хвиля ${best.wave}, ${formatDate(best.savedAt)})`;
      this.drawText(label, CENTER_X, 600, 13, '#8995a5');
    }
  }

  private drawPause(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(2, 6, 12, 0.55)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawText('ПАУЗА', CENTER_X, CENTER_Y - 90, 44, '#ffe6a8', 'center', 'bold');
    this.drawText('P — продовжити', CENTER_X, CENTER_Y + 90, 18, '#cfd8e3');
  }

  private drawGameOver(view: RenderSnapshot): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(2, 6, 12, 0.6)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawText('МАЯК ЗГАС', CENTER_X, 150, 50, '#ff9f8f', 'center', 'bold');
    const summary = `Рахунок ${formatScore(view.score)}   ·   хвиля ${view.wave}   ·   розвіяно ${view.kills}`;
    this.drawText(summary, CENTER_X, 210, 18, '#cfd8e3');
    if (view.newRecord) {
      this.drawText('Новий рекорд!', CENTER_X, 246, 20, '#ffe6a8', 'center', 'bold');
    } else if (view.best) {
      this.drawText(`Рекорд ${formatScore(view.best.score)} (хвиля ${view.best.wave})`, CENTER_X, 246, 15, '#8995a5');
    }
    if (view.time - view.gameOverTime > 1) {
      this.drawText('Enter або клік — ще раз', CENTER_X, 470, 20, '#ffffff', 'center', 'bold');
    }
  }

  private drawDebug(view: RenderSnapshot): void {
    const ctx = this.ctx;
    const lines = [
      `fps: ${Math.round(view.fps)}`,
      `state: ${view.state}`,
      `enemies: ${view.enemies.length}`,
      `barrels: ${view.barrels.length}`,
      `particles: ${view.particles.length}`,
      `flash listeners: ${view.flashListeners}`,
      `hurt listeners: ${view.hurtListeners}`,
    ];
    const top = HEIGHT - 16 - lines.length * 18;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(12, top, 200, lines.length * 18 + 8);
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = '#7dff9a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => ctx.fillText(line, 22, top + 13 + i * 18));
  }
}