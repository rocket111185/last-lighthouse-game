import { CENTER_X, CENTER_Y, ISLAND_RADIUS } from './config';
import { EventBus, type FlashEvent } from './EventBus';
import { HighScoreStore, type HighScore } from './HighScoreStore';
import { InputHandler } from './InputHandler';
import { Player } from './Player';
import { Renderer, type FlashRing } from './Renderer';
import { SoundManager } from './SoundManager';
import { WaveManager } from './WaveManager';
import type { Enemy } from './entities/Enemy';
import { BARREL_OIL_REWARD, type OilBarrel } from './entities/OilBarrel';
import { Particle } from './entities/Particle';
import type { GameState } from './types';
import { vibrate } from './utils/browser';
import { angleTo, chance, distance, lerp, randomRange } from './utils/math';

const MAX_PARTICLES = 1500;

export class Game {
  private readonly renderer: Renderer;
  private readonly events = new EventBus();
  private readonly sound = new SoundManager();
  private readonly highScores = new HighScoreStore();
  private readonly waves = new WaveManager();
  private readonly input: InputHandler;

  private player: Player;
  private state: GameState = 'menu';
  private stateBeforePause: GameState = 'playing';

  private enemies: Enemy[] = [];
  private barrels: OilBarrel[] = [];
  private particles: Particle[] = [];
  private flashRings: FlashRing[] = [];

  private score = 0;
  private kills = 0;
  private best: HighScore | null = null;
  private newRecord = false;

  private waveBreakTimer = 0;
  private gameOverTime = 0;
  private flashRequested = false;

  private time = 0;
  private shakeTime = 0;
  private shakePower = 0;
  private screenFlash = 0;
  private bannerText = '';
  private bannerTime = 0;

  private showDebug = false;
  private fps = 60;
  private lastFrame = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');
    this.renderer = new Renderer(ctx);
    this.player = new Player(this.events);
    this.best = this.highScores.getBest();

    this.input = new InputHandler(canvas, {
      onInteract: () => this.sound.unlock(),
      onStartRequested: () => this.tryStartNewGame(),
      onFlashRequested: () => {
        if (this.state === 'playing' || this.state === 'between-waves') {
          this.flashRequested = true;
        }
      },
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => this.sound.toggleMute(),
      onToggleDebug: () => {
        this.showDebug = !this.showDebug;
      },
      onBlur: () => {
        if (this.state === 'playing' || this.state === 'between-waves') {
          this.togglePause();
        }
      },
    });

    this.events.on('flash', (event) => this.onFlash(event));
    this.events.on('hurt', (event) => this.onHurt(event.amount));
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

  private tryStartNewGame(): boolean {
    if (this.state === 'menu' || (this.state === 'gameover' && this.time - this.gameOverTime > 1)) {
      this.newGame();
      return true;
    }
    return false;
  }

  private togglePause(): void {
    if (this.state === 'playing' || this.state === 'between-waves') {
      this.stateBeforePause = this.state;
      this.state = 'paused';
      this.input.resetMouseDown();
    } else if (this.state === 'paused') {
      this.state = this.stateBeforePause;
    }
  }

  private newGame(): void {
    this.player = new Player(this.events);
    this.waves.reset();
    this.enemies = [];
    this.barrels = [];
    this.particles = [];
    this.flashRings = [];
    this.score = 0;
    this.kills = 0;
    this.newRecord = false;
    this.flashRequested = false;
    this.startWave(1);
    this.sound.play('start');
  }

  private startWave(wave: number): void {
    this.waves.startWave(wave);
    this.state = 'playing';
    this.showBanner(`Хвиля ${wave}`);
  }

  private gameOver(): void {
    this.state = 'gameover';
    this.gameOverTime = this.time;
    this.input.resetMouseDown();
    const best = this.highScores.getBest();
    this.newRecord = this.score > 0 && (!best || this.score > best.score);
    if (this.newRecord) this.highScores.save(this.score, this.waves.wave);
    this.best = this.highScores.getBest();
    this.spawnParticles(CENTER_X, CENTER_Y, '#ffcf6b', 60);
    this.shake(14, 0.6);
    this.sound.play('gameover');
  }

  private update(dt: number): void {
    if (this.state === 'paused') return;
    this.time += dt;
    this.updateEffects(dt);
    if (this.state === 'menu' || this.state === 'gameover') return;

    this.updatePlayer(dt);
    this.waves.updateSpawning(
      dt,
      this.state === 'playing',
      (enemy, isSiren) => {
        this.enemies.push(enemy);
        if (isSiren) this.spawnParticles(enemy.x, enemy.y, '#d59bff', 24);
      },
      (barrel) => this.barrels.push(barrel),
    );
    this.updateEnemies(dt);
    this.updateBarrels(dt);
    this.updateWaveProgress(dt);

    if (this.player.isDead) {
      this.gameOver();
    }
  }

  private updatePlayer(dt: number): void {
    this.player.setFocusing(this.input.mouseDown);
    const targetAngle = angleTo(this.player.x, this.player.y, this.input.mouseX, this.input.mouseY);
    this.player.rotateBeam(targetAngle, dt);
    this.player.drainOil(dt);
    this.player.updateCooldowns(dt);

    if (this.flashRequested) {
      this.flashRequested = false;
      if (!this.player.flash()) {
        this.sound.play('denied');
      }
    }
  }

  private updateEnemies(dt: number): void {
    const beamPower = this.player.getBeamPower();
    for (const enemy of this.enemies) {
      enemy.update(dt, this.player);
      if (enemy.dead) continue;

      enemy.lit = this.player.isPointInBeam(enemy.x, enemy.y, enemy.radius);
      if (enemy.lit) {
        if (enemy.takeDamage(beamPower * dt)) {
          this.onEnemyKilled(enemy);
        }
        if (chance(dt * 10)) this.spawnParticles(enemy.x, enemy.y, '#fff3c4', 1);
      }

      if (!enemy.dead && enemy.collidesWithIsland) {
        const dist = distance(this.player.x, this.player.y, enemy.x, enemy.y);
        if (dist < ISLAND_RADIUS + enemy.radius) {
          enemy.dead = true;
          this.player.damage(enemy.damage);
          this.spawnParticles(enemy.x, enemy.y, enemy.color, 20);
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private updateBarrels(dt: number): void {
    const beamPower = this.player.getBeamPower();
    for (const barrel of this.barrels) {
      barrel.update(dt);
      if (barrel.dead) continue;

      barrel.lit = this.player.isPointInBeam(barrel.x, barrel.y, barrel.radius);
      if (barrel.lit) {
        if (chance(dt * 10)) this.spawnParticles(barrel.x, barrel.y, '#fff3c4', 1);
        if (barrel.applyLight(beamPower, dt)) {
          this.player.refillOil(BARREL_OIL_REWARD);
          this.spawnParticles(barrel.x, barrel.y, '#ffcf6b', 14);
          this.sound.play('barrel');
        }
      }
    }
    this.barrels = this.barrels.filter((b) => !b.dead);
  }

  private updateWaveProgress(dt: number): void {
    if (this.state === 'playing' && !this.waves.hasPendingEnemies && this.enemies.length === 0) {
      const bonus = 100 * this.waves.wave;
      this.score += bonus;
      this.player.repair(10);
      this.player.refillOil(15);
      this.state = 'between-waves';
      this.waveBreakTimer = 3.5;
      this.showBanner(`Хвилю ${this.waves.wave} відбито! +${bonus}`);
      this.sound.play('wave');
    } else if (this.state === 'between-waves') {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) this.startWave(this.waves.wave + 1);
    }
  }

  private onEnemyKilled(enemy: Enemy): void {
    this.score += enemy.scoreValue;
    this.kills++;
    this.spawnParticles(enemy.x, enemy.y, enemy.color, 16);
    this.sound.play('kill');
  }

  private onFlash(event: FlashEvent): void {
    this.flashRings.push({ x: event.x, y: event.y, radius: event.radius, age: 0 });
    this.screenFlash = 0.5;
    this.sound.play('flash');

    for (const enemy of this.enemies) {
      const result = enemy.applyFlash(event.x, event.y, event.radius);
      if (result.hit) {
        this.spawnParticles(enemy.x, enemy.y, '#ffffff', 3);
      }
      if (result.killed) {
        this.onEnemyKilled(enemy);
      }
    }
  }

  private onHurt(amount: number): void {
    this.shake(3 + amount * 0.35, 0.3);
    this.sound.play('hurt');
    vibrate(50);
  }

  private updateEffects(dt: number): void {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);
    for (const ring of this.flashRings) ring.age += dt;
    this.flashRings = this.flashRings.filter((ring) => ring.age < 0.5);
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.5);
    this.bannerTime = Math.max(0, this.bannerTime - dt);
  }

  private spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randomRange(20, 140);
      const life = randomRange(0.35, 0.9);
      const size = randomRange(1.5, 3.5);
      this.particles.push(new Particle(x, y, color, angle, speed, life, size));
    }
  }

  private shake(power: number, duration: number): void {
    this.shakePower = this.shakeTime > 0 ? Math.max(this.shakePower, power) : power;
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTime = 2.2;
  }

  private render(): void {
    this.renderer.render({
      state: this.state,
      time: this.time,
      gameOverTime: this.gameOverTime,
      shakeTime: this.shakeTime,
      shakePower: this.shakePower,
      screenFlash: this.screenFlash,
      bannerText: this.bannerText,
      bannerTime: this.bannerTime,
      player: this.player,
      enemies: this.enemies,
      barrels: this.barrels,
      particles: this.particles,
      flashRings: this.flashRings,
      score: this.score,
      kills: this.kills,
      wave: this.waves.wave,
      best: this.best,
      newRecord: this.newRecord,
      muted: this.sound.muted,
      showDebug: this.showDebug,
      fps: this.fps,
      flashListenerCount: this.events.listenerCount('flash'),
      hurtListenerCount: this.events.listenerCount('hurt'),
    });
  }
}