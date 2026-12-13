import { AudioManager } from './AudioManager';
import { CENTER_X, CENTER_Y, ISLAND_RADIUS } from './config';
import { EventBus, type FlashEvent } from './EventBus';
import { type HighScore, HighScoreStorage } from './HighScoreStorage';
import { InputController } from './InputController';
import { type FlashRing, Renderer } from './Renderer';
import { WaveSpawner } from './WaveSpawner';
import type { Enemy, EnemyContext } from './entities/Enemy';
import type { OilBarrel } from './entities/OilBarrel';
import { Particle } from './entities/Particle';
import { Player } from './model/Player';
import type { GameState } from './types';
import { vibrate } from './utils/browser';
import { angleDiff, angleTo, chance, distance, lerp, randomRange } from './utils/math';

const MAX_PARTICLES = 1500;

export class Game implements EnemyContext {
  readonly events = new EventBus();
  player = new Player(this.events);
  score = 0;
  kills = 0;
  wave = 0;

  state: GameState = 'menu';
  private stateBeforePause: 'playing' | 'wave-break' = 'playing';

  enemies: Enemy[] = [];
  barrels: OilBarrel[] = [];
  particles: Particle[] = [];

  private readonly audio = new AudioManager();
  private readonly highScores = new HighScoreStorage();
  private readonly spawner = new WaveSpawner(this);
  private readonly renderer: Renderer;
  private readonly input: InputController;

  private best: HighScore | null = null;
  private newRecord = false;

  private waveBreakTimer = 0;
  private gameOverTime = 0;
  private flashRequested = false;

  private time = 0;
  private shakeTime = 0;
  private shakePower = 0;
  private screenFlash = 0;
  private flashRings: FlashRing[] = [];
  private bannerText = '';
  private bannerTime = 0;

  private showDebug = false;
  private fps = 60;
  private lastFrame = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.best = this.highScores.getBest();
    this.input = new InputController(canvas, {
      onInteract: () => this.audio.unlock(),
      onConfirm: () => this.tryStartGame(),
      onFlash: () => {
        if (this.state === 'playing' || this.state === 'wave-break') this.flashRequested = true;
      },
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => this.audio.toggleMute(),
      onToggleDebug: () => {
        this.showDebug = !this.showDebug;
      },
      onBlur: () => {
        if (this.state === 'playing' || this.state === 'wave-break') this.togglePause();
      },
    });
    this.events.on('flash', (event) => this.onFlash(event));
    this.events.on('hurt', (event) => this.onHurt(event.amount));
  }

  start(): void {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.loop);
  }

  addScore(points: number): void {
    this.score += points;
    this.kills++;
  }

  playSound(name: string): void {
    this.audio.play(name);
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (dt > 0) this.fps = lerp(this.fps, 1 / dt, 0.05);
    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  };

  // ---------------------------------------------------------------- game flow

  private tryStartGame(): boolean {
    if (this.state === 'menu' || (this.state === 'gameover' && this.time - this.gameOverTime > 1)) {
      this.newGame();
      return true;
    }
    return false;
  }

  private togglePause(): void {
    if (this.state === 'playing' || this.state === 'wave-break') {
      this.stateBeforePause = this.state;
      this.state = 'paused';
      this.input.releaseMouse();
    } else if (this.state === 'paused') {
      this.state = this.stateBeforePause;
    }
  }

  private newGame(): void {
    for (const e of this.enemies) e.destroy();
    this.player = new Player(this.events);
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
    this.enemies = [];
    this.barrels = [];
    this.particles = [];
    this.flashRings = [];
    this.newRecord = false;
    this.flashRequested = false;
    this.spawner.reset();
    this.startWave(1);
    this.playSound('start');
  }

  private startWave(wave: number): void {
    this.wave = wave;
    this.spawner.startWave(wave);
    this.state = 'playing';
    this.showBanner(`Хвиля ${wave}`);
  }

  private gameOver(): void {
    this.state = 'gameover';
    this.gameOverTime = this.time;
    this.input.releaseMouse();
    const best = this.highScores.getBest();
    this.newRecord = this.score > 0 && (!best || this.score > best.score);
    this.best = this.newRecord ? this.highScores.save(this.score, this.wave) : best;
    this.spawnParticles(CENTER_X, CENTER_Y, '#ffcf6b', 60);
    this.shake(14, 0.6);
    this.playSound('gameover');
  }

  // ---------------------------------------------------------------- update

  update(dt: number): void {
    if (this.state === 'paused') return;
    this.time += dt;
    this.updateEffects(dt);
    if (this.state === 'menu' || this.state === 'gameover') return;

    const player = this.player;

    // lighthouse
    player.setFocusing(this.input.mouseDown);
    const targetAngle = angleTo(player.x, player.y, this.input.mouseX, this.input.mouseY);
    player.rotateBeam(targetAngle, dt);
    player.drainOil(dt);
    player.updateCooldowns(dt);
    if (this.flashRequested) {
      this.flashRequested = false;
      if (!player.flash()) {
        this.playSound('denied');
      }
    }

    // spawning
    this.spawner.update(dt, this.state === 'playing', this.enemies, this.barrels);

    // enemies vs the beam and the island
    const beamLength = player.getBeamLength();
    const beamHalfAngle = player.getBeamHalfAngle();
    const beamPower = player.getBeamPower();
    for (const e of this.enemies) {
      e.update(dt);
      if (e.dead) continue;

      e.lit = this.isLitByBeam(e.x, e.y, e.radius, player, beamLength, beamHalfAngle);
      if (e.lit) {
        e.takeDamage(beamPower * dt);
        if (chance(dt * 10)) this.spawnParticles(e.x, e.y, '#fff3c4', 1);
      }

      const dist = distance(player.x, player.y, e.x, e.y);
      if (e.damage > 0 && !e.dead && dist < ISLAND_RADIUS + e.radius) {
        e.dead = true;
        player.damage(e.damage);
        this.spawnParticles(e.x, e.y, e.color, 20);
      }
    }
    for (const e of this.enemies) {
      if (e.dead) e.destroy();
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    // oil barrels vs the beam
    for (const b of this.barrels) {
      b.update(dt);
      if (b.dead) continue;

      b.lit = this.isLitByBeam(b.x, b.y, b.radius, player, beamLength, beamHalfAngle);
      if (b.lit) {
        if (b.illuminate(beamPower * dt)) {
          player.refillOil(25);
          this.spawnParticles(b.x, b.y, '#ffcf6b', 14);
          this.playSound('barrel');
        } else if (chance(dt * 10)) {
          this.spawnParticles(b.x, b.y, '#fff3c4', 1);
        }
      }
    }
    this.barrels = this.barrels.filter((b) => !b.dead);

    // waves
    if (this.state === 'playing' && !this.spawner.hasPendingEnemies && this.enemies.length === 0) {
      const bonus = 100 * this.wave;
      this.score += bonus;
      player.repair(10);
      player.refillOil(15);
      this.state = 'wave-break';
      this.waveBreakTimer = 3.5;
      this.showBanner(`Хвилю ${this.wave} відбито! +${bonus}`);
      this.playSound('wave');
    } else if (this.state === 'wave-break') {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) this.startWave(this.wave + 1);
    }

    if (player.isDead()) {
      this.gameOver();
    }
  }

  private isLitByBeam(
    x: number,
    y: number,
    radius: number,
    player: Player,
    beamLength: number,
    beamHalfAngle: number,
  ): boolean {
    const dist = distance(player.x, player.y, x, y);
    const angle = angleTo(player.x, player.y, x, y);
    const spread = beamHalfAngle + Math.atan2(radius, Math.max(dist, 1));
    return dist - radius < beamLength && Math.abs(angleDiff(angle, player.beamAngle)) < spread;
  }

  // ---------------------------------------------------------------- effects

  private updateEffects(dt: number): void {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);
    for (const ring of this.flashRings) ring.age += dt;
    this.flashRings = this.flashRings.filter((ring) => ring.age < 0.5);
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.5);
    this.bannerTime = Math.max(0, this.bannerTime - dt);
  }

  spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = randomRange(20, 140);
      const life = randomRange(0.35, 0.9);
      const size = randomRange(1.5, 3.5);
      this.particles.push(new Particle(x, y, color, angle, speed, life, size));
    }
  }

  shake(power: number, duration: number): void {
    this.shakePower = this.shakeTime > 0 ? Math.max(this.shakePower, power) : power;
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTime = 2.2;
  }

  private onFlash(event: FlashEvent): void {
    this.flashRings.push({ x: event.x, y: event.y, radius: event.radius, age: 0 });
    this.screenFlash = 0.5;
    this.playSound('flash');
  }

  private onHurt(amount: number): void {
    this.shake(3 + amount * 0.35, 0.3);
    this.playSound('hurt');
    vibrate(50);
  }

  // ---------------------------------------------------------------- render

  render(): void {
    this.renderer.render({
      state: this.state,
      player: this.player,
      enemies: this.enemies,
      barrels: this.barrels,
      particles: this.particles,
      flashRings: this.flashRings,
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      best: this.best,
      newRecord: this.newRecord,
      muted: this.audio.muted,
      time: this.time,
      gameOverTime: this.gameOverTime,
      shakeTime: this.shakeTime,
      shakePower: this.shakePower,
      screenFlash: this.screenFlash,
      bannerText: this.bannerText,
      bannerTime: this.bannerTime,
      showDebug: this.showDebug,
      fps: this.fps,
      flashListeners: this.events.listenerCount('flash'),
      hurtListeners: this.events.listenerCount('hurt'),
    });
  }
}