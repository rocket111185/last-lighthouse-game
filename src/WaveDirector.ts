import { CENTER_X, CENTER_Y, HEIGHT, WIDTH } from './config';
import { ENEMY_KINDS } from './entities/enemyKinds';
import { clamp } from './lib/math';
import { chance, randomRange, shuffle } from './lib/random';
import type { EnemyType } from './types';

export interface Spawner {
  spawnEnemy(type: EnemyType, x: number, y: number): void;
  spawnBarrel(x: number, y: number): void;
}

/** Decides what appears on the sea and when: enemy waves and drifting oil barrels. */
export class WaveDirector {
  private queue: EnemyType[] = [];
  private timer = 0;
  private interval = 1.5;
  private barrelTimer = 7;

  constructor(private readonly spawner: Spawner) {}

  /** Every enemy of the current wave has already appeared. */
  get waveSpawned(): boolean {
    return this.queue.length === 0;
  }

  reset(): void {
    this.queue = [];
    this.barrelTimer = 7;
  }

  startWave(wave: number): void {
    this.queue = buildWave(wave);
    this.interval = Math.max(0.45, 1.5 - wave * 0.1);
    this.timer = 1;
  }

  update(dt: number): void {
    if (this.queue.length > 0) {
      this.timer -= dt;
      if (this.timer <= 0) {
        const type = this.queue.pop()!;
        const [x, y] = ENEMY_KINDS[type].spawn === 'surface' ? randomSurfacePoint() : randomEdgePoint();
        this.spawner.spawnEnemy(type, x, y);
        this.timer = this.interval * randomRange(0.6, 1.4);
      }
    }

    this.barrelTimer -= dt;
    if (this.barrelTimer <= 0) {
      const x = chance(0.5) ? -20 : WIDTH + 20;
      const y = chance(0.5) ? randomRange(70, 230) : randomRange(410, 570);
      this.spawner.spawnBarrel(x, y);
      this.barrelTimer = randomRange(11, 16);
    }
  }
}

function buildWave(wave: number): EnemyType[] {
  const queue: EnemyType[] = [];
  const count = 5 + wave * 3;
  for (let i = 0; i < count; i++) {
    if (wave >= 3 && chance(Math.min(0.25, 0.06 + wave * 0.02))) {
      queue.push('brute');
    } else if (wave >= 2 && chance(0.3)) {
      queue.push('runner');
    } else {
      queue.push('wisp');
    }
  }
  const sirens = wave >= 4 ? Math.min(3, Math.floor((wave - 2) / 2)) : 0;
  for (let i = 0; i < sirens; i++) queue.push('siren');
  return shuffle(queue);
}

/** Just off the screen edge, so the enemy swims in. */
function randomEdgePoint(): [number, number] {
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

/** Within the beam's reach, so the enemy can surface right in the water. */
function randomSurfacePoint(): [number, number] {
  const angle = Math.random() * Math.PI * 2;
  const dist = randomRange(200, 250);
  const x = CENTER_X + Math.cos(angle) * dist;
  const y = clamp(CENTER_Y + Math.sin(angle) * dist, 50, HEIGHT - 50);
  return [x, y];
}
