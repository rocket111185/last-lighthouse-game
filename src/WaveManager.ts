import { CENTER_X, CENTER_Y, HEIGHT, WIDTH } from './config';
import { createEnemy } from './entities/createEnemy';
import type { Enemy } from './entities/Enemy';
import { OilBarrel } from './entities/OilBarrel';
import type { EnemyType } from './types';
import { chance, clamp, randomRange, shuffle } from './utils/math';

export class WaveManager {
  wave = 0;
  private spawnQueue: EnemyType[] = [];
  private spawnTimer = 0;
  private spawnInterval = 1.5;
  private barrelTimer = 7;

  reset(): void {
    this.wave = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.spawnInterval = 1.5;
    this.barrelTimer = 7;
  }

  startWave(wave: number): void {
    this.wave = wave;
    this.spawnQueue = this.buildWave(wave);
    this.spawnInterval = Math.max(0.45, 1.5 - wave * 0.1);
    this.spawnTimer = 1;
  }

  get hasPendingEnemies(): boolean {
    return this.spawnQueue.length > 0;
  }

  updateSpawning(
    dt: number,
    canSpawnEnemies: boolean,
    onEnemySpawned: (enemy: Enemy, isSiren: boolean) => void,
    onBarrelSpawned: (barrel: OilBarrel) => void,
  ): void {
    if (canSpawnEnemies && this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const type = this.spawnQueue.pop()!;
        const enemy = this.spawnEnemy(type);
        onEnemySpawned(enemy, type === 'siren');
        this.spawnTimer = this.spawnInterval * randomRange(0.6, 1.4);
      }
    }

    this.barrelTimer -= dt;
    if (this.barrelTimer <= 0) {
      onBarrelSpawned(this.spawnBarrel());
      this.barrelTimer = randomRange(11, 16);
    }
  }

  private buildWave(wave: number): EnemyType[] {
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

  private spawnEnemy(type: EnemyType): Enemy {
    if (type === 'siren') {
      const angle = Math.random() * Math.PI * 2;
      const dist = randomRange(200, 250);
      const x = CENTER_X + Math.cos(angle) * dist;
      const y = clamp(CENTER_Y + Math.sin(angle) * dist, 50, HEIGHT - 50);
      return createEnemy(type, x, y);
    }
    const [x, y] = this.randomEdgePoint();
    return createEnemy(type, x, y);
  }

  private spawnBarrel(): OilBarrel {
    const x = chance(0.5) ? -20 : WIDTH + 20;
    const y = chance(0.5) ? randomRange(70, 230) : randomRange(410, 570);
    return new OilBarrel(x, y);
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
}