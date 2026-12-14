import { CENTER_X, CENTER_Y, HEIGHT, ISLAND_RADIUS, WIDTH } from '../config';
import { GameManager } from '../GameManager';
// import { Utils } from '../Utils';
import { randomRange, distance, angleTo, angleDiff, chance, shuffle, clamp } from '../utils/MathUtils';
import { DriftingPickup } from '../entities/DriftingPickup';
import type { Enemy } from '../entities/Enemy';
import { Siren } from '../entities/Siren';
import type { IEnemyFactory } from '../factories/IEnemyFactory';
import type { Player } from '../model/Player';
import type { PlayerService } from '../services/PlayerService';
import type { EnemyType } from '../types';
import type { EffectsSystem } from './EffectsSystem';

export interface WaveStepResult {
  waveClearedBonus: number | null;
}

export class WaveDirector {
  private spawnQueue: EnemyType[] = [];
  private spawnTimer = 0;
  private spawnInterval = 1.5;
  private pickupTimer = 0;

  constructor(
    private readonly enemyFactory: IEnemyFactory,
    private readonly playerService: PlayerService,
    private readonly effects: EffectsSystem,
  ) {}

  reset(): void {
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.pickupTimer = 7;
  }

  startWave(wave: number): void {
    GameManager.instance.wave = wave;
    this.spawnQueue = this.buildWave(wave);
    this.spawnInterval = Math.max(0.45, 1.5 - wave * 0.1);
    this.spawnTimer = 1;
    this.effects.showBanner(`Хвиля ${wave}`);
  }

  update(dt: number, isActiveWave: boolean, player: Player, entities: Enemy[]): WaveStepResult {
    // Spawning
    if (isActiveWave && this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy(this.spawnQueue.pop()!, entities);
        this.spawnTimer = this.spawnInterval * randomRange(0.6, 1.4);
      }
    }

    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.spawnPickup(entities);
      this.pickupTimer = randomRange(11, 16);
    }

    // Entity updates, beam damage, and island collision
    const beamLength = this.playerService.getBeamLength(player);
    const beamHalfAngle = this.playerService.getBeamHalfAngle(player);
    const beamPower = this.playerService.getBeamPower(player);

    for (const e of entities) {
      e.update(dt);
      if (e.dead) continue;

      const dist = distance(player.x, player.y, e.x, e.y);
      const angle = angleTo(player.x, player.y, e.x, e.y);
      const spread = beamHalfAngle + Math.atan2(e.radius, Math.max(dist, 1));
      e.lit = dist - e.radius < beamLength && Math.abs(angleDiff(angle, player.beamAngle)) < spread;

      if (e.lit) {
        e.takeDamage(beamPower * dt);
        if (chance(dt * 10)) {
          this.effects.spawnParticles(e.x, e.y, '#fff3c4', 1);
        }
      }

      if (e instanceof DriftingPickup) {
        if (e.x < -40 || e.x > WIDTH + 40) e.dispose();
      } else if (!(e instanceof Siren) && !e.dead && dist < ISLAND_RADIUS + e.radius) {
        e.dispose();
        this.playerService.damage(player, e.damage);
        this.effects.spawnParticles(e.x, e.y, e.color, 20);
      }
    }

    // Remove dead entities in-place so external references stay valid
    for (let i = entities.length - 1; i >= 0; i--) {
      if (entities[i].dead) entities.splice(i, 1);
    }

    // Wave completion check
    if (isActiveWave && this.spawnQueue.length === 0) {
      const enemiesLeft = entities.filter((e) => !(e instanceof DriftingPickup)).length;
      if (enemiesLeft === 0) {
        return { waveClearedBonus: 100 * GameManager.instance.wave };
      }
    }

    return { waveClearedBonus: null };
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

  private spawnEnemy(type: EnemyType, entities: Enemy[]): void {
    if (type === 'siren') {
      const angle = Math.random() * Math.PI * 2;
      const dist = randomRange(200, 250);
      const x = CENTER_X + Math.cos(angle) * dist;
      const y = clamp(CENTER_Y + Math.sin(angle) * dist, 50, HEIGHT - 50);
      entities.push(this.enemyFactory.createEnemy(type, x, y));
      this.effects.spawnParticles(x, y, '#d59bff', 24);
      return;
    }
    const [x, y] = this.randomEdgePoint();
    entities.push(this.enemyFactory.createEnemy(type, x, y));
  }

  private spawnPickup(entities: Enemy[]): void {
    const type = chance(0.5) ? 'barrel' : 'beer';
    const x = chance(0.5) ? -20 : WIDTH + 20;
    const y = chance(0.5) ? randomRange(70, 230) : randomRange(410, 570);
    entities.push(this.enemyFactory.createEnemy(type, x, y));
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
