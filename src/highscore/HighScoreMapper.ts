// import { Utils } from '../utils/Utils';
import { formatDate } from '../utils/DateFormatter';
import type { HighScoreDto } from './HighScoreDto';
import { HighScoreEntity } from './HighScoreEntity';
import { HighScoreModel } from './HighScoreModel';

export class HighScoreMapper {
  static toDto(entity: HighScoreEntity): HighScoreDto {
    return {
      score: String(entity.score),
      wave: String(entity.wave),
      savedAt: entity.savedAt.toISOString(),
    };
  }

  static fromDto(dto: HighScoreDto): HighScoreEntity {
    return new HighScoreEntity(Number(dto.score), Number(dto.wave), new Date(dto.savedAt));
  }

  static toModel(entity: HighScoreEntity): HighScoreModel {
    return new HighScoreModel(entity.score, entity.wave, formatDate(entity.savedAt));
  }
}
