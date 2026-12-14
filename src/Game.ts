import { CENTER_X, CENTER_Y } from './config';
import { GameManager } from './GameManager';
import { angleTo, lerp } from './utils/MathUtils';
import { vibrate } from './utils/PhoneUtils';
import type { Enemy } from './entities/Enemy';
import { EnemyFactoryProvider } from './factories/EnemyFactoryProvider';
import type { HighScoreModel } from './highscore/HighScoreModel';
import { HighScoreService } from './highscore/HighScoreService';
import { PlayerService } from './services/PlayerService';
import { AudioService } from './systems/AudioService';
import { EffectsSystem } from './systems/EffectsSystem';
import { GameRenderer } from './systems/GameRenderer';
import { GameState } from './systems/GameState';
import { InputController } from './systems/InputController';
import { WaveDirector } from './systems/WaveDirector';

export class Game {
  state = GameState.Menu;
  private stateBeforePause = GameState.Playing;

  entities: Enemy[] = [];

  private readonly audio = new AudioService();
  private readonly effects = new EffectsSystem();
  private readonly playerService = new PlayerService();
  private readonly highScores = new HighScoreService();
  private readonly waveDirector: WaveDirector;
  private readonly renderer: GameRenderer;
  private readonly input: InputController;

  private best: HighScoreModel | null = null;
  private newRecord = false;
  private waveBreakTimer = 0;
  private gameOverTime = 0;
  private flashRequested = false;

  private time = 0;
  private showDebug = false;
  private fps = 60;
  private lastFrame = 0;
  private frameId: number | null = null;
  private disposed = false;
  private readonly subscriptions: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');

    this.best = this.highScores.getBest();
    this.waveDirector = new WaveDirector(
      EnemyFactoryProvider.getFactory(),
      this.playerService,
      this.effects,
    );
    this.renderer = new GameRenderer(ctx, this.playerService);
    this.input = new InputController(canvas, {
      onInteract: () => this.audio.unlock(),
      onStartOrRestart: () => {
        if (
          this.state === GameState.Menu ||
          (this.state === GameState.GameOver && this.time - this.gameOverTime > 1)
        ) {
          this.newGame();
        }
      },
      onFlash: () => {
        if (this.state === GameState.Playing || this.state === GameState.WaveBreak) {
          this.flashRequested = true;
        }
      },
      onTogglePause: () => this.togglePause(),
      onWindowBlur: () => {
        if (this.state === GameState.Playing || this.state === GameState.WaveBreak) {
          this.togglePause();
        }
      },
      onToggleMute: () => this.audio.toggleMute(),
      onToggleDebug: () => {
        this.showDebug = !this.showDebug;
      },
    });

    this.subscriptions.push(
      GameManager.instance.events.on('flash', (event) => {
        this.effects.addFlashRing(event.x, event.y, event.radius);
        this.audio.play('flash');
      }),
      GameManager.instance.events.on('hurt', (event) => {
        this.effects.shake(3 + event.amount * 0.35, 0.3);
        this.audio.play('hurt');
        vibrate(50);
      }),
    );
  }

  start(): void {
    if (this.disposed || this.frameId !== null) return;
    this.lastFrame = performance.now();
    this.frameId = requestAnimationFrame(this.loop);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
    this.input.dispose();
    for (const unsubscribe of this.subscriptions) unsubscribe();
    this.subscriptions.length = 0;
    for (const entity of this.entities) entity.dispose();
    this.entities = [];
    this.audio.dispose();
  }

  // Facade methods kept so existing entities can trigger VFX/audio without coupling
  spawnParticles(x: number, y: number, color: string, count: number): void {
    this.effects.spawnParticles(x, y, color, count);
  }

  shake(power: number, duration: number): void {
    this.effects.shake(power, duration);
  }

  playSound(name: string): void {
    this.audio.play(name);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (dt > 0) this.fps = lerp(this.fps, 1 / dt, 0.05);
    this.update(dt);
    this.render();
    if (!this.disposed) this.frameId = requestAnimationFrame(this.loop);
  };

  private togglePause(): void {
    if (this.state === GameState.Playing || this.state === GameState.WaveBreak) {
      this.stateBeforePause = this.state;
      this.state = GameState.Paused;
      this.input.mouseDown = false;
    } else if (this.state === GameState.Paused) {
      this.state = this.stateBeforePause;
    }
  }

  private newGame(): void {
    for (const entity of this.entities) entity.dispose();
    GameManager.instance.reset();
    this.entities = [];
    this.effects.reset();
    this.waveDirector.reset();
    this.newRecord = false;
    this.flashRequested = false;
    this.beginWave(1);
    this.audio.play('start');
  }

  private beginWave(wave: number): void {
    this.state = GameState.Playing;
    this.waveDirector.startWave(wave);
  }

  private gameOver(): void {
    const gm = GameManager.instance;
    this.state = GameState.GameOver;
    this.gameOverTime = this.time;
    this.input.mouseDown = false;

    const best = this.highScores.getBest();
    this.newRecord = gm.score > 0 && (!best || gm.score > best.score);
    if (this.newRecord) this.highScores.save(gm.score, gm.wave);
    this.best = this.highScores.getBest();

    this.effects.spawnParticles(CENTER_X, CENTER_Y, '#ffcf6b', 60);
    this.effects.shake(14, 0.6);
    this.audio.play('gameover');
  }

  update(dt: number): void {
    if (this.state === GameState.Paused) return;
    this.time += dt;
    this.effects.update(dt);
    if (this.state === GameState.Menu || this.state === GameState.GameOver) return;

    const gm = GameManager.instance;
    const player = gm.player;

    // Player beam & flash
    player.focusing = this.input.mouseDown && player.availableOil > 0;
    const targetAngle = angleTo(player.x, player.y, this.input.mouseX, this.input.mouseY);
    this.playerService.rotateBeam(player, targetAngle, dt);
    this.playerService.drainOil(player, dt);
    this.playerService.updateCooldowns(player, dt);

    if (this.flashRequested) {
      this.flashRequested = false;
      if (this.playerService.canFlash(player)) {
        this.playerService.flash(player);
      } else {
        this.audio.play('denied');
      }
    }

    // Wave & entities
    const { waveClearedBonus } = this.waveDirector.update(
      dt,
      this.state === GameState.Playing,
      player,
      this.entities,
    );

    if (waveClearedBonus !== null) {
      gm.score += waveClearedBonus;
      this.playerService.repair(player, 10);
      this.playerService.refillOil(player, 15);
      this.state = GameState.WaveBreak;
      this.waveBreakTimer = 3.5;
      this.effects.showBanner(`Хвилю ${gm.wave} відбито! +${waveClearedBonus}`);
      this.audio.play('wave');
    } else if (this.state === GameState.WaveBreak) {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) this.beginWave(gm.wave + 1);
    }

    if (this.playerService.isDead(player)) {
      this.gameOver();
    }
  }

  render(): void {
    this.renderer.render({
      state: this.state,
      time: this.time,
      gameOverTime: this.gameOverTime,
      fps: this.fps,
      muted: this.audio.muted,
      showDebug: this.showDebug,
      best: this.best,
      newRecord: this.newRecord,
      entities: this.entities,
      effects: this.effects,
    });
  }
}
