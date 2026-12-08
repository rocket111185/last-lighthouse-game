import { CENTER_X, CENTER_Y, HEIGHT, ISLAND_RADIUS, WIDTH } from './config';
import { Effects } from './Effects';
import type { EventBus, FlashEvent } from './EventBus';
import type { HighScore, HighScoreStore } from './HighScoreStore';
import { drawHud } from './hud';
import type { Action, Input } from './Input';
import { vibrate } from './lib/device';
import { distance, lerp } from './lib/math';
import { chance } from './lib/random';
import { Player } from './Player';
import { drawBeam, drawIsland, drawSea, drawVignette } from './scene';
import { saveSettings } from './settings';
import type { Sound, SoundName } from './Sound';
import type { EnemyType, GameState } from './types';
import { WaveDirector, type Spawner } from './WaveDirector';
import type { World } from './World';
import { Barrel } from './entities/Barrel';
import { createEnemy } from './entities/createEnemy';
import type { Enemy } from './entities/Enemy';

/**
 * The game itself: the state machine (menu, waves, pause, game over) and the rules
 * that tie the lighthouse, the enemies and the barrels together.
 * Input, sound, storage, effects, spawning and drawing live in their own modules.
 */
export class Game implements World, Spawner {
  state: GameState = 'menu';
  private stateBeforePause: GameState = 'playing';

  player: Player;
  score = 0;
  kills = 0;
  wave = 0;
  enemies: Enemy[] = [];
  barrels: Barrel[] = [];

  readonly effects = new Effects();
  private readonly waves = new WaveDirector(this);
  private best: HighScore | null;
  private newRecord = false;
  private waveBreakTimer = 0;
  private gameOverTime = 0;
  private flashRequested = false;
  private banner = { text: '', time: 0 };

  private time = 0;
  private showDebug = false;
  private fps = 60;
  private lastFrame = 0;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    readonly events: EventBus,
    private readonly input: Input,
    private readonly sound: Sound,
    private readonly highScores: HighScoreStore,
  ) {
    this.player = new Player(events);
    this.best = highScores.load();
    input.onAction((action) => this.onAction(action));
    events.on('flash', (event) => this.onFlash(event));
    events.on('hurt', (event) => this.onHurt(event.amount));
  }

  start(): void {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.loop);
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (dt > 0) this.fps = lerp(this.fps, 1 / dt, 0.05);
    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  };

  // ---------------------------------------------------------------- World and Spawner

  addKill(points: number): void {
    this.score += points;
    this.kills++;
  }

  spawnParticles(x: number, y: number, color: string, count: number): void {
    this.effects.spawnParticles(x, y, color, count);
  }

  playSound(name: SoundName): void {
    this.sound.play(name);
  }

  spawnEnemy(type: EnemyType, x: number, y: number): void {
    const enemy = createEnemy(type, x, y, this);
    this.enemies.push(enemy);
    // enemies that surface right in the water make a splash
    const onScreen = x >= 0 && x <= WIDTH && y >= 0 && y <= HEIGHT;
    if (onScreen) this.effects.spawnParticles(x, y, enemy.color, 24);
  }

  spawnBarrel(x: number, y: number): void {
    this.barrels.push(new Barrel(x, y, this));
  }

  // ---------------------------------------------------------------- game flow

  private onAction(action: Action): void {
    this.sound.unlock();
    const inPlay = this.state === 'playing' || this.state === 'waveBreak';
    const canStart = this.state === 'menu' || (this.state === 'gameOver' && this.time - this.gameOverTime > 1);
    switch (action) {
      case 'start':
      case 'primary':
        if (canStart) {
          this.input.releaseFocus();
          this.newGame();
        }
        break;
      case 'flash':
        if (inPlay) this.flashRequested = true;
        break;
      case 'pause':
        this.togglePause();
        break;
      case 'focusLost':
        if (inPlay) this.togglePause();
        break;
      case 'toggleSound':
        this.sound.muted = !this.sound.muted;
        saveSettings({ muted: this.sound.muted });
        break;
      case 'toggleDebug':
        this.showDebug = !this.showDebug;
        break;
    }
  }

  private togglePause(): void {
    if (this.state === 'playing' || this.state === 'waveBreak') {
      this.stateBeforePause = this.state;
      this.state = 'paused';
    } else if (this.state === 'paused') {
      this.state = this.stateBeforePause;
    }
  }

  private newGame(): void {
    this.player = new Player(this.events);
    this.score = 0;
    this.kills = 0;
    for (const e of this.enemies) e.dispose();
    this.enemies = [];
    this.barrels = [];
    this.effects.clear();
    this.waves.reset();
    this.newRecord = false;
    this.flashRequested = false;
    this.startWave(1);
    this.sound.play('start');
  }

  private startWave(wave: number): void {
    this.wave = wave;
    this.waves.startWave(wave);
    this.state = 'playing';
    this.showBanner(`Хвиля ${wave}`);
  }

  private finishWave(): void {
    const bonus = 100 * this.wave;
    this.score += bonus;
    this.player.repair(10);
    this.player.refillOil(15);
    this.state = 'waveBreak';
    this.waveBreakTimer = 3.5;
    this.showBanner(`Хвилю ${this.wave} відбито! +${bonus}`);
    this.sound.play('wave');
  }

  private gameOver(): void {
    this.state = 'gameOver';
    this.gameOverTime = this.time;
    this.newRecord = this.highScores.submit(this.score, this.wave);
    this.best = this.highScores.load();
    this.effects.spawnParticles(CENTER_X, CENTER_Y, '#ffcf6b', 60);
    this.effects.shake(14, 0.6);
    this.sound.play('gameover');
  }

  private showBanner(text: string): void {
    this.banner = { text, time: 2.2 };
  }

  private onFlash(event: FlashEvent): void {
    this.effects.flashRing(event.x, event.y, event.radius);
    for (const b of this.barrels) {
      if (distance(b.x, b.y, event.x, event.y) <= event.radius + b.radius) b.takeLight(1.5);
    }
    this.sound.play('flash');
  }

  private onHurt(amount: number): void {
    this.effects.shake(3 + amount * 0.35, 0.3);
    this.sound.play('hurt');
    vibrate(50);
  }

  // ---------------------------------------------------------------- update

  update(dt: number): void {
    if (this.state === 'paused') return;
    this.time += dt;
    this.effects.update(dt);
    this.banner.time = Math.max(0, this.banner.time - dt);
    if (this.state === 'menu' || this.state === 'gameOver') return;

    this.updateLighthouse(dt);
    this.waves.update(dt);
    this.updateEnemies(dt);
    this.updateBarrels(dt);

    if (this.state === 'playing' && this.waves.waveSpawned && this.enemies.length === 0) {
      this.finishWave();
    } else if (this.state === 'waveBreak') {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) this.startWave(this.wave + 1);
    }

    if (this.player.isDead) this.gameOver();
  }

  private updateLighthouse(dt: number): void {
    const player = this.player;
    player.setFocus(this.input.focusHeld);
    player.aimAt(this.input.mouseX, this.input.mouseY, dt);
    player.update(dt);
    if (this.flashRequested) {
      this.flashRequested = false;
      if (!player.tryFlash()) this.sound.play('denied');
    }
  }

  private updateEnemies(dt: number): void {
    const player = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.update(dt);
      e.lit = player.illuminates(e.x, e.y, e.radius);
      if (e.lit) {
        e.takeLight(player.beamPower * dt);
        if (chance(dt * 10)) this.effects.spawnParticles(e.x, e.y, '#fff3c4', 1);
      }
      if (!e.dead && distance(player.x, player.y, e.x, e.y) < ISLAND_RADIUS + e.radius) {
        e.dead = true;
        player.takeDamage(e.damage);
        this.effects.spawnParticles(e.x, e.y, e.color, 20);
      }
    }
    for (const e of this.enemies) {
      if (e.dead) e.dispose();
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private updateBarrels(dt: number): void {
    for (const b of this.barrels) {
      b.update(dt);
      b.lit = this.player.illuminates(b.x, b.y, b.radius);
      if (b.lit) b.takeLight(this.player.beamPower * dt);
    }
    this.barrels = this.barrels.filter((b) => !b.done);
  }

  // ---------------------------------------------------------------- render

  render(): void {
    const ctx = this.ctx;
    const player = this.player;
    const inGame = this.state !== 'menu';
    const intensity = inGame ? this.lampIntensity() : 1;

    ctx.save();
    this.effects.applyShake(ctx);
    drawSea(ctx, this.time);
    for (const b of this.barrels) b.draw(ctx);
    for (const e of this.enemies) e.draw(ctx);
    if (inGame) {
      drawBeam(ctx, player.beamAngle, player.beamLength, player.beamHalfAngle, intensity);
    } else {
      drawBeam(ctx, this.time * 0.6, 300, 0.3, 1);
    }
    drawIsland(ctx, intensity, this.time);
    this.effects.drawWorld(ctx);
    ctx.restore();

    drawVignette(ctx);
    this.effects.drawScreen(ctx);
    drawHud(ctx, {
      state: this.state,
      time: this.time,
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      player,
      best: this.best,
      newRecord: this.newRecord,
      canRestart: this.time - this.gameOverTime > 1,
      muted: this.sound.muted,
      banner: this.banner,
      debugLines: this.showDebug ? this.debugLines() : null,
    });
  }

  private lampIntensity(): number {
    const player = this.player;
    if (this.state === 'gameOver') return 0.15;
    if (player.oil <= 0) return 0.4;
    if (player.oil < 15) return 0.75 + 0.25 * Math.sin(this.time * 25);
    return player.focusing ? 1.15 : 1;
  }

  private debugLines(): string[] {
    return [
      `fps: ${Math.round(this.fps)}`,
      `state: ${this.state}`,
      `enemies: ${this.enemies.length}`,
      `barrels: ${this.barrels.length}`,
      `particles: ${this.effects.particleCount}`,
      `flash listeners: ${this.events.listenerCount('flash')}`,
      `hurt listeners: ${this.events.listenerCount('hurt')}`,
    ];
  }
}
