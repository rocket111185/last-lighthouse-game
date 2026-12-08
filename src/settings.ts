import { loadJson, saveJson } from './lib/storage';

const SETTINGS_KEY = 'last-lighthouse.settings';

export interface Settings {
  muted: boolean;
}

export function loadSettings(): Settings {
  const stored = loadJson<Partial<Settings>>(SETTINGS_KEY, {});
  return { muted: Boolean(stored.muted) };
}

export function saveSettings(settings: Settings): void {
  saveJson(SETTINGS_KEY, settings);
}
