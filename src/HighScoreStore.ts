import { loadJson, saveJson } from './lib/storage';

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

/** The best result, kept in localStorage. */
export class HighScoreStore {
  load(): HighScore | null {
    const stored = loadJson<StoredHighScore | null>(STORAGE_KEY, null);
    if (!stored) return null;
    // the first version stored numbers as strings; Number() reads both
    return { score: Number(stored.score), wave: Number(stored.wave), savedAt: new Date(stored.savedAt) };
  }

  /** Saves the result if it beats the record. Returns true when it is a new record. */
  submit(score: number, wave: number): boolean {
    const best = this.load();
    if (score <= 0 || (best && score <= best.score)) return false;
    const record: StoredHighScore = { score, wave, savedAt: new Date().toISOString() };
    saveJson(STORAGE_KEY, record);
    return true;
  }
}
