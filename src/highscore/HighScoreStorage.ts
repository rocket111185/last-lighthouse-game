import { Utils } from "../Utils";

const STORAGE_KEY = "last-lighthouse.highscore";

export interface HighScore {
  score: number;
  wave: number;
  savedAtLabel: string;
}

interface StoredHighScore {
  score: number;
  wave: number;
  savedAt: string;
}

export class HighScoreStorage {
  static getBest(): HighScore | null {
    const raw = Utils.loadJson<StoredHighScore | null>(STORAGE_KEY, null);
    if (!raw) return null;
    return {
      score: Number(raw.score),
      wave: Number(raw.wave),
      savedAtLabel: Utils.formatDate(new Date(raw.savedAt)),
    };
  }

  static save(score: number, wave: number): void {
    Utils.saveJson(STORAGE_KEY, {
      score,
      wave,
      savedAt: new Date().toISOString(),
    });
  }
}
