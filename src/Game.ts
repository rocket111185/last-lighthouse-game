import { CENTER_X, CENTER_Y, HEIGHT, ISLAND_RADIUS, WIDTH } from "./config";
import { EventBus, type FlashEvent } from "./EventBus";
import { GameState } from "./GameState";
import { Renderer } from "./Renderer";
import { SoundManager, type SoundName } from "./SoundManager";
import { Utils } from "./Utils";
import { LivingEntity } from "./entities/LivingEntity";
import { Particle } from "./entities/Particle";
import { EnemyFactory } from "./factories/EnemyFactory";
import { HighScoreStorage } from "./highscore/HighScoreStorage";
import type { HighScore } from "./highscore/HighScoreStorage";
import { Player } from "./model/Player";
import type { EnemyType } from "./types";

const MAX_PARTICLES = 1500;

export interface FlashRing {
  x: number;
  y: number;
  radius: number;
  age: number;
}

export class Game {
  private readonly renderer: Renderer;
  readonly sound = new SoundManager();
  readonly events = new EventBus();

  player: Player;
  score = 0;
  kills = 0;
  wave = 0;

  state: GameState = GameState.Menu;
  private stateBeforePause: GameState = GameState.Playing;

  entities: LivingEntity[] = [];
  particles: Particle[] = [];

  best: HighScore | null = null;
  newRecord = false;

  private spawnQueue: EnemyType[] = [];
  private spawnTimer = 0;
  private spawnInterval = 1.5;
  private waveBreakTimer = 0;
  private barrelTimer = 0;
  gameOverTime = 0;

  private mouseX = CENTER_X;
  private mouseY = 0;
  private mouseDown = false;
  private flashRequested = false;

  time = 0;
  shakeTime = 0;
  shakePower = 0;
  screenFlash = 0;
  flashRings: FlashRing[] = [];
  bannerText = "";
  bannerTime = 0;

  showDebug = false;
  fps = 60;
  private lastFrame = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.player = new Player(this.events);
    this.best = HighScoreStorage.getBest();
    this.bindInput();
    this.events.on("flash", (event) => this.onFlash(event));
    this.events.on("hurt", (event) => this.onHurt(event.amount));
  }

  addScore(points: number): void {
    this.score += points;
    this.kills++;
  }

  playSound(name: SoundName): void {
    this.sound.play(name);
  }

  start(): void {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.loop);
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (dt > 0) this.fps = Utils.lerp(this.fps, 1 / dt, 0.05);
    this.update(dt);
    this.renderer.render(this);
    requestAnimationFrame(this.loop);
  };

  private bindInput(): void {
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    window.addEventListener("mouseup", (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    window.addEventListener("blur", () => {
      this.mouseDown = false;
      if (
        this.state === GameState.Playing ||
        this.state === GameState.BetweenWaves
      ) {
        this.togglePause();
      }
    });
    this.canvas.addEventListener("mousemove", (event) =>
      this.onMouseMove(event),
    );
    this.canvas.addEventListener("mousedown", (event) =>
      this.onMouseDown(event),
    );
    this.canvas.addEventListener("contextmenu", (event) =>
      event.preventDefault(),
    );
  }

  private onKeyDown(event: KeyboardEvent): void {
    this.sound.unlock();
    switch (event.code) {
      case "Enter":
        if (
          this.state === GameState.Menu ||
          (this.state === GameState.GameOver &&
            this.time - this.gameOverTime > 1)
        ) {
          this.newGame();
        }
        break;
      case "Space":
        event.preventDefault();
        if (
          this.state === GameState.Playing ||
          this.state === GameState.BetweenWaves
        ) {
          this.flashRequested = true;
        }
        break;
      case "KeyP":
      case "Escape":
        this.togglePause();
        break;
      case "KeyM":
        this.sound.toggleMute();
        break;
      case "Backquote":
        this.showDebug = !this.showDebug;
        break;
    }
  }

  private onMouseMove(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    this.mouseY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  }

  private onMouseDown(event: MouseEvent): void {
    this.sound.unlock();
    this.onMouseMove(event);
    if (
      this.state === GameState.Menu ||
      (this.state === GameState.GameOver && this.time - this.gameOverTime > 1)
    ) {
      this.newGame();
      return;
    }
    if (event.button === 0) this.mouseDown = true;
    if (
      event.button === 2 &&
      (this.state === GameState.Playing ||
        this.state === GameState.BetweenWaves)
    ) {
      this.flashRequested = true;
    }
  }

  private togglePause(): void {
    if (
      this.state === GameState.Playing ||
      this.state === GameState.BetweenWaves
    ) {
      this.stateBeforePause = this.state;
      this.state = GameState.Paused;
      this.mouseDown = false;
    } else if (this.state === GameState.Paused) {
      this.state = this.stateBeforePause;
    }
  }

  private newGame(): void {
    for (const e of this.entities) {
      e.destroy();
    }
    this.player = new Player(this.events);
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
    this.entities = [];
    this.particles = [];
    this.flashRings = [];
    this.newRecord = false;
    this.flashRequested = false;
    this.barrelTimer = 7;
    this.startWave(1);
    this.playSound("start");
  }

  private startWave(wave: number): void {
    this.wave = wave;
    this.spawnQueue = this.buildWave(wave);
    this.spawnInterval = Math.max(0.45, 1.5 - wave * 0.1);
    this.spawnTimer = 1;
    this.state = GameState.Playing;
    this.showBanner(`Хвиля ${wave}`);
  }

  private buildWave(wave: number): EnemyType[] {
    const queue: EnemyType[] = [];
    const count = 5 + wave * 3;
    for (let i = 0; i < count; i++) {
      if (wave >= 3 && Utils.chance(Math.min(0.25, 0.06 + wave * 0.02))) {
        queue.push("brute");
      } else if (wave >= 2 && Utils.chance(0.3)) {
        queue.push("runner");
      } else {
        queue.push("wisp");
      }
    }
    const sirens = wave >= 4 ? Math.min(3, Math.floor((wave - 2) / 2)) : 0;
    for (let i = 0; i < sirens; i++) queue.push("siren");
    return Utils.shuffle(queue);
  }

  private gameOver(): void {
    this.state = GameState.GameOver;
    this.gameOverTime = this.time;
    this.mouseDown = false;
    const best = HighScoreStorage.getBest();
    this.newRecord = this.score > 0 && (!best || this.score > best.score);
    if (this.newRecord) HighScoreStorage.save(this.score, this.wave);
    this.best = HighScoreStorage.getBest();
    this.spawnParticles(CENTER_X, CENTER_Y, "#ffcf6b", 60);
    this.shake(14, 0.6);
    this.playSound("gameover");
  }

  update(dt: number): void {
    if (this.state === GameState.Paused) return;
    this.time += dt;
    this.updateEffects(dt);
    if (this.state === GameState.Menu || this.state === GameState.GameOver) {
      return;
    }

    const player = this.player;

    player.focusing = this.mouseDown && player.oil > 0;
    const targetAngle = Utils.angleTo(
      player.x,
      player.y,
      this.mouseX,
      this.mouseY,
    );
    player.rotateBeam(targetAngle, dt);
    player.drainOil(dt);
    player.updateCooldowns(dt);
    if (this.flashRequested) {
      this.flashRequested = false;
      if (player.canFlash()) {
        player.flash();
      } else {
        this.playSound("denied");
      }
    }

    if (this.state === GameState.Playing && this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy(this.spawnQueue.pop()!);
        this.spawnTimer = this.spawnInterval * Utils.randomRange(0.6, 1.4);
      }
    }
    this.barrelTimer -= dt;
    if (this.barrelTimer <= 0) {
      this.spawnBarrel();
      this.barrelTimer = Utils.randomRange(11, 16);
    }

    const beamLength = player.getBeamLength();
    const beamHalfAngle = player.getBeamHalfAngle();
    const beamPower = player.getBeamPower();
    for (const e of this.entities) {
      e.update(dt);
      if (e.dead) continue;

      const dist = Utils.distance(player.x, player.y, e.x, e.y);
      const angle = Utils.angleTo(player.x, player.y, e.x, e.y);
      const spread = beamHalfAngle + Math.atan2(e.radius, Math.max(dist, 1));
      e.lit =
        dist - e.radius < beamLength &&
        Math.abs(Utils.angleDiff(angle, player.beamAngle)) < spread;
      if (e.lit) {
        e.takeDamage(beamPower * dt);
        if (Utils.chance(dt * 10)) this.spawnParticles(e.x, e.y, "#fff3c4", 1);
      }

      e.onOutOfBounds(WIDTH);
      if (!e.dead && e.damagesIsland && dist < ISLAND_RADIUS + e.radius) {
        e.dead = true;
        player.damage(e.damage);
        this.spawnParticles(e.x, e.y, e.color, 20);
      }
    }
    for (const e of this.entities) {
      if (e.dead) e.destroy();
    }
    this.entities = this.entities.filter((e) => !e.dead);

    if (this.state === GameState.Playing && this.spawnQueue.length === 0) {
      const enemiesLeft = this.entities.filter((e) => e.isHostile).length;
      if (enemiesLeft === 0) {
        const bonus = 100 * this.wave;
        this.score += bonus;
        player.repair(10);
        player.refillOil(15);
        this.state = GameState.BetweenWaves;
        this.waveBreakTimer = 3.5;
        this.showBanner(`Хвилю ${this.wave} відбито! +${bonus}`);
        this.playSound("wave");
      }
    } else if (this.state === GameState.BetweenWaves) {
      this.waveBreakTimer -= dt;
      if (this.waveBreakTimer <= 0) this.startWave(this.wave + 1);
    }

    if (player.isDead()) {
      this.gameOver();
    }
  }

  private spawnEnemy(type: EnemyType): void {
    if (type === "siren") {
      const angle = Math.random() * Math.PI * 2;
      const dist = Utils.randomRange(200, 250);
      const x = CENTER_X + Math.cos(angle) * dist;
      const y = Utils.clamp(CENTER_Y + Math.sin(angle) * dist, 50, HEIGHT - 50);
      this.entities.push(EnemyFactory.create(type, x, y, this));
      this.spawnParticles(x, y, "#d59bff", 24);
      return;
    }
    const [x, y] = this.randomEdgePoint();
    this.entities.push(EnemyFactory.create(type, x, y, this));
  }

  private spawnBarrel(): void {
    const x = Utils.chance(0.5) ? -20 : WIDTH + 20;
    const y = Utils.chance(0.5)
      ? Utils.randomRange(70, 230)
      : Utils.randomRange(410, 570);
    this.entities.push(EnemyFactory.create("barrel", x, y, this));
  }

  private randomEdgePoint(): [number, number] {
    const margin = 30;
    let p = Math.random() * 2 * (WIDTH + HEIGHT);
    if (p < WIDTH) return [p, -margin];
    p -= WIDTH;
    if (p < HEIGHT) return [WIDTH + margin, p];
    p -= HEIGHT;
    if (p < WIDTH) return [p, HEIGHT + margin];
    p -= WIDTH;
    return [-margin, p];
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

  spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Utils.randomRange(20, 140);
      const life = Utils.randomRange(0.35, 0.9);
      const size = Utils.randomRange(1.5, 3.5);
      this.particles.push(new Particle(x, y, color, angle, speed, life, size));
    }
  }

  shake(power: number, duration: number): void {
    this.shakePower =
      this.shakeTime > 0 ? Math.max(this.shakePower, power) : power;
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTime = 2.2;
  }

  private onFlash(event: FlashEvent): void {
    this.flashRings.push({
      x: event.x,
      y: event.y,
      radius: event.radius,
      age: 0,
    });
    this.screenFlash = 0.5;
    this.playSound("flash");
  }

  private onHurt(amount: number): void {
    this.shake(3 + amount * 0.35, 0.3);
    this.playSound("hurt");
    Utils.vibrate(50);
  }
}
