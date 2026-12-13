const SETTINGS_KEY = "last-lighthouse.settings";

export type SoundName =
  | "kill"
  | "hurt"
  | "flash"
  | "barrel"
  | "wave"
  | "start"
  | "denied"
  | "gameover";

export class SoundManager {
  private audio: AudioContext | null = null;
  private muted = false;

  constructor() {
    this.loadSettings();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.saveSettings();
  }

  unlock(): void {
    if (!this.audio) {
      if (typeof AudioContext === "undefined") return;
      this.audio = new AudioContext();
    }
    if (this.audio.state === "suspended") void this.audio.resume();
  }

  play(name: SoundName): void {
    if (this.muted || !this.audio) return;
    switch (name) {
      case "kill":
        this.tone(520, 880, 0.12, "triangle", 0.06);
        break;
      case "hurt":
        this.tone(160, 50, 0.3, "sawtooth", 0.08);
        break;
      case "flash":
        this.tone(180, 1400, 0.35, "sine", 0.08);
        break;
      case "barrel":
        this.tone(660, 660, 0.1, "sine", 0.07);
        this.tone(990, 990, 0.18, "sine", 0.07, 0.09);
        break;
      case "wave":
        this.tone(440, 440, 0.12, "triangle", 0.07);
        this.tone(554, 554, 0.12, "triangle", 0.07, 0.12);
        this.tone(659, 659, 0.3, "triangle", 0.07, 0.24);
        break;
      case "start":
        this.tone(330, 660, 0.25, "triangle", 0.07);
        break;
      case "denied":
        this.tone(110, 100, 0.08, "square", 0.03);
        break;
      case "gameover":
        this.tone(440, 70, 1.2, "triangle", 0.1);
        break;
    }
  }

  private tone(
    from: number,
    to: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    const audio = this.audio;
    if (!audio) return;
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) this.muted = Boolean(JSON.parse(raw).muted);
    } catch {
      this.muted = false;
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ muted: this.muted }));
    } catch {
      return;
    }
  }
}
