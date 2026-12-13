import { Utils } from '../Utils';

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

/** Keeps the best result in localStorage. */
export class HighScoreStorage {
  getBest(): HighScore | null {
    const stored = Utils.loadJson<StoredHighScore | null>(STORAGE_KEY, null);
    if (!stored) return null;
    // Number() also reads records saved by older versions, where the values were strings.
    const score = Number(stored.score);
    const wave = Number(stored.wave);
    if (!Number.isFinite(score) || !Number.isFinite(wave)) return null;
    return { score, wave, savedAt: new Date(stored.savedAt) };
  }

  save(score: number, wave: number): void {
    const stored: StoredHighScore = { score, wave, savedAt: new Date().toISOString() };
    Utils.saveJson(STORAGE_KEY, stored);
  }
}
