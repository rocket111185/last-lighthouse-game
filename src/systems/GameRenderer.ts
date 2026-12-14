import { CENTER_X, CENTER_Y, HEIGHT, ISLAND_RADIUS, WIDTH } from '../config';
import { GameManager } from '../GameManager';
import { randomRange, clamp, formatScore } from '../utils/MathUtils';
import { isTouchDevice } from '../utils/PhoneUtils';
import type { Enemy } from '../entities/Enemy';
import type { HighScoreModel } from '../highscore/HighScoreModel';
import type { Player } from '../model/Player';
import { FLASH_COOLDOWN, FLASH_COST, type PlayerService } from '../services/PlayerService';
import type { EffectsSystem } from './EffectsSystem';
import { GameState } from './GameState';

const ROCKS: [number, number, number][] = [
  [-26, -14, 12],
  [22, -22, 10],
  [27, 13, 13],
  [-18, 24, 11],
  [4, 29, 9],
  [-33, 7, 8],
];

export interface RenderContext {
  state: GameState;
  time: number;
  gameOverTime: number;
  fps: number;
  muted: boolean;
  showDebug: boolean;
  best: HighScoreModel | null;
  newRecord: boolean;
  entities: readonly Enemy[];
  effects: EffectsSystem;
}

export class GameRenderer {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly playerService: PlayerService,
  ) {}

  render(view: RenderContext): void {
    const ctx = this.ctx;
    const player = GameManager.instance.player;
    const inGame = view.state !== GameState.Menu;

    ctx.save();
    if (view.effects.shakeTime > 0) {
      ctx.translate(
        randomRange(-1, 1) * view.effects.shakePower,
        randomRange(-1, 1) * view.effects.shakePower,
      );
    }

    this.drawSea(ctx, view.time);
    for (const e of view.entities) e.draw(ctx);

    const intensity = inGame ? this.getLampIntensity(view.state, view.time, player) : 1;
    if (inGame) {
      const length = this.playerService.getBeamLength(player);
      const halfAngle = this.playerService.getBeamHalfAngle(player);
      this.drawBeam(ctx, player.beamAngle, length, halfAngle, intensity);
    } else {
      this.drawBeam(ctx, view.time * 0.6, 300, 0.3, 1);
    }

    this.drawIsland(ctx, view.time, intensity);
    for (const p of view.effects.particles) p.draw(ctx);
    this.drawFlashRings(ctx, view.effects);
    ctx.restore();

    this.drawVignette(ctx);
    if (view.effects.screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 230, ${view.effects.screenFlash * 0.35})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    if (inGame) this.drawHud(ctx, player, view.best, view.muted);
    if (
      view.effects.bannerTime > 0 &&
      (view.state === GameState.Playing || view.state === GameState.WaveBreak)
    ) {
      this.drawBanner(ctx, view.effects.bannerText, view.effects.bannerTime);
    }
    if (view.state === GameState.Menu) this.drawMenu(ctx, view.time, view.best);
    if (view.state === GameState.Paused) this.drawPause(ctx);
    if (view.state === GameState.GameOver) {
      this.drawGameOver(ctx, view.time, view.gameOverTime, view.best, view.newRecord);
    }
    if (view.showDebug) this.drawDebug(ctx, view);
  }

  private getLampIntensity(state: GameState, time: number, player: Player): number {
    if (state === GameState.GameOver) return 0.15;
    if (player.availableOil <= 0) return 0.4;
    if (player.availableOil < 15) return 0.75 + 0.25 * Math.sin(time * 25);
    return player.focusing ? 1.15 : 1;
  }

  private drawSea(ctx: CanvasRenderingContext2D, time: number): void {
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

  private drawBeam(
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

  private drawIsland(ctx: CanvasRenderingContext2D, time: number, intensity: number): void {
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

  private drawFlashRings(ctx: CanvasRenderingContext2D, effects: EffectsSystem): void {
    for (const ring of effects.flashRings) {
      const t = ring.age / 0.5;
      ctx.strokeStyle = `rgba(255, 250, 230, ${0.8 * (1 - t)})`;
      ctx.lineWidth = 6 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius * Math.min(1, t * 1.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawVignette(ctx: CanvasRenderingContext2D): void {
    const vignette = ctx.createRadialGradient(CENTER_X, CENTER_Y, 220, CENTER_X, CENTER_Y, 620);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  private drawHud(
    ctx: CanvasRenderingContext2D,
    player: Player,
    best: HighScoreModel | null,
    muted: boolean,
  ): void {
    const gm = GameManager.instance;
    this.drawBar(ctx, 20, 20, player.hp / player.maxHp, '#ff6b6b', `Маяк ${Math.ceil(player.hp)}`);
    this.drawBar(ctx, 20, 42, player.oil / player.maxOil, '#ffcf6b', `Олива ${Math.floor(player.oil)}`);

    const flashReady = 1 - player.flashCooldown / FLASH_COOLDOWN;
    const canAfford = player.availableOil >= FLASH_COST;
    const flashLabel = flashReady >= 1 && canAfford ? 'Спалах готовий' : 'Спалах';
    this.drawBar(ctx, 20, 64, flashReady, canAfford ? '#e8f1ff' : '#5c6470', flashLabel);

    if (player.barrelOil > 0) {
      this.drawText(ctx, `Бочки: ${Math.ceil(player.barrelOil)} оливи (витрата ×0.5)`, 20, 94, 12, '#ffcf6b', 'left');
    }

    this.drawText(ctx, formatScore(gm.score), WIDTH - 20, 30, 26, '#ffe6a8', 'right', 'bold');
    this.drawText(ctx, `Хвиля ${gm.wave}`, WIDTH - 20, 58, 15, '#cfd8e3', 'right');
    if (best) {
      this.drawText(ctx, `Рекорд ${formatScore(best.score)}`, WIDTH - 20, 80, 13, '#8995a5', 'right');
    }
    if (muted) {
      this.drawText(ctx, 'звук вимкнено (M)', WIDTH - 20, HEIGHT - 20, 12, '#8995a5', 'right');
    }
  }

  private drawBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    fraction: number,
    color: string,
    label: string,
  ): void {
    const width = 180;
    const height = 12;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width * clamp(fraction, 0, 1), height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
    this.drawText(ctx, label, x + width + 10, y + height / 2, 12, '#cfd8e3', 'left');
  }

  private drawText(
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

  private drawBanner(ctx: CanvasRenderingContext2D, text: string, bannerTime: number): void {
    ctx.globalAlpha = Math.min(1, bannerTime * 2);
    this.drawText(ctx, text, CENTER_X, 140, 30, '#ffe6a8', 'center', 'bold');
    ctx.globalAlpha = 1;
  }

  private drawMenu(ctx: CanvasRenderingContext2D, time: number, best: HighScoreModel | null): void {
    ctx.fillStyle = 'rgba(2, 6, 12, 0.45)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawText(ctx, 'ОСТАННІЙ МАЯК', CENTER_X, 130, 54, '#ffe6a8', 'center', 'bold');
    this.drawText(ctx, 'Не підпускай привидів до острова', CENTER_X, 180, 18, '#cfd8e3');
    if (isTouchDevice()) {
      this.drawText(ctx, 'Для гри потрібні миша і клавіатура', CENTER_X, 212, 14, '#ff9f9f');
    }

    const lines = [
      'Миша — повертати промінь',
      'Затиснута ліва кнопка — вузький далекий промінь (витрачає більше оливи)',
      'Пробіл або права кнопка — спалах навколо маяка',
      'Лови світлом бочки з оливою і гаси сирен, поки вони не випили всю оливу',
      'Пиво відновлює 50 здоров’я та 50 оливи',
      'P — пауза   ·   M — звук',
    ];
    lines.forEach((line, i) => this.drawText(ctx, line, CENTER_X, 404 + i * 26, 15, '#9fb0c4'));

    if (Math.sin(time * 4) > -0.3) {
      this.drawText(ctx, 'Enter або клік — почати', CENTER_X, 556, 20, '#ffffff', 'center', 'bold');
    }
    if (best) {
      const label = `Рекорд: ${formatScore(best.score)} (хвиля ${best.wave}, ${best.savedAtLabel})`;
      this.drawText(ctx, label, CENTER_X, 600, 13, '#8995a5');
    }
  }

  private drawPause(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(2, 6, 12, 0.55)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawText(ctx, 'ПАУЗА', CENTER_X, CENTER_Y - 90, 44, '#ffe6a8', 'center', 'bold');
    this.drawText(ctx, 'P — продовжити', CENTER_X, CENTER_Y + 90, 18, '#cfd8e3');
  }

  private drawGameOver(
    ctx: CanvasRenderingContext2D,
    time: number,
    gameOverTime: number,
    best: HighScoreModel | null,
    newRecord: boolean,
  ): void {
    const gm = GameManager.instance;
    ctx.fillStyle = 'rgba(2, 6, 12, 0.6)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    this.drawText(ctx, 'МАЯК ЗГАС', CENTER_X, 150, 50, '#ff9f8f', 'center', 'bold');

    const summary = `Рахунок ${formatScore(gm.score)}   ·   хвиля ${gm.wave}   ·   розвіяно ${gm.kills}`;
    this.drawText(ctx, summary, CENTER_X, 210, 18, '#cfd8e3');

    if (newRecord) {
      this.drawText(ctx, 'Новий рекорд!', CENTER_X, 246, 20, '#ffe6a8', 'center', 'bold');
    } else if (best) {
      this.drawText(ctx, `Рекорд ${formatScore(best.score)} (хвиля ${best.wave})`, CENTER_X, 246, 15, '#8995a5');
    }

    if (time - gameOverTime > 1) {
      this.drawText(ctx, 'Enter або клік — ще раз', CENTER_X, 470, 20, '#ffffff', 'center', 'bold');
    }
  }

  private drawDebug(ctx: CanvasRenderingContext2D, view: RenderContext): void {
    const gm = GameManager.instance;
    const lines = [
      `fps: ${Math.round(view.fps)}`,
      `state: ${view.state}`,
      `entities: ${view.entities.length}`,
      `particles: ${view.effects.particles.length}`,
      `flash listeners: ${gm.events.listenerCount('flash')}`,
      `hurt listeners: ${gm.events.listenerCount('hurt')}`,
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
