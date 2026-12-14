import { HighScoreEntity } from './HighScoreEntity';
import { HighScoreMapper } from './HighScoreMapper';
import type { HighScoreModel } from './HighScoreModel';
import type { IHighScoreRepository } from './IHighScoreRepository';
import { LocalStorageHighScoreRepository } from './LocalStorageHighScoreRepository';

export class HighScoreService {
  constructor(
    private readonly repository: IHighScoreRepository = new LocalStorageHighScoreRepository(),
  ) {}

  getBest(): HighScoreModel | null {
    const entity = this.repository.findBest();
    return entity ? HighScoreMapper.toModel(entity) : null;
  }

  save(score: number, wave: number): void {
    const entity = new HighScoreEntity(score, wave, new Date());
    this.repository.save(entity);
  }
}
