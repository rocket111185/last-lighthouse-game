import { Utils } from './Utils';

const STORAGE_KEY = 'last-lighthouse.highscore';

export interface HighScore {
  score: number;
  wave: number;
  savedAt: Date;
}

interface StoredHighScore {
  score: number | string;
  wave: number | string;
  savedAt: string;
}

export class HighScoreStorage {
  getBest(): HighScore | null {
    const raw = Utils.loadJson<StoredHighScore | null>(STORAGE_KEY, null);
    if (!raw) return null;

    const score = Number(raw.score);
    const wave = Number(raw.wave);
    const savedAt = new Date(raw.savedAt);
    if (!Number.isFinite(score) || !Number.isFinite(wave) || Number.isNaN(savedAt.getTime())) {
      return null;
    }

    return { score, wave, savedAt };
  }

  save(score: number, wave: number): HighScore {
    const savedAt = new Date();
    Utils.saveJson(STORAGE_KEY, {
      score,
      wave,
      savedAt: savedAt.toISOString(),
    });
    return { score, wave, savedAt };
  }
}