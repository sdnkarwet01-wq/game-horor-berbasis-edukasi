import { AudioSettings, SaveState } from './types';

const SAVE_KEY = 'misteri_sekolah_terkutuk_save_v1';
const AUDIO_KEY = 'misteri_sekolah_terkutuk_audio_v1';

export class SaveSystem {
  public static saveGame(state: SaveState): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  public static loadGame(): SaveState | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveState;
      if (!parsed || typeof parsed.version !== 'number') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  public static hasSavedGame(): boolean {
    return this.loadGame() !== null;
  }

  public static clearSave(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Ignore
    }
  }

  public static saveAudioSettings(settings: AudioSettings): void {
    try {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }

  public static loadAudioSettings(): AudioSettings | null {
    try {
      const raw = localStorage.getItem(AUDIO_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AudioSettings;
    } catch {
      return null;
    }
  }
}
