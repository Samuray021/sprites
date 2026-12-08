import { Howl, Howler } from 'howler';
import type { Settings } from '../progression/save';

type Cue = 'drop' | 'merge' | 'clear';
export class GameAudio {
  private sounds = new Map<Cue, Howl>();
  private settings?: Settings;
  private unlocked = false;

  configure(settings: Settings) {
    this.settings = settings;
    Howler.mute(settings.mute);
    Howler.volume(settings.volume);
  }

  // Register verified local sources when a sound pack is available.
  register(cue: Cue, localSources: string[]) {
    const sources = localSources.filter(path => path.startsWith('/assets/audio/'));
    if (!sources.length) return;
    this.sounds.get(cue)?.unload();
    this.sounds.set(cue, new Howl({ src: sources, preload: false, pool: 6 }));
  }

  unlock() { this.unlocked = true; }

  play(cue: Cue) {
    if (!this.unlocked || !this.settings || this.settings.mute) return;
    const sound = this.sounds.get(cue);
    sound?.volume(this.settings.effects);
    sound?.play();
  }

  pause() { for (const sound of this.sounds.values()) sound.stop(); }
}
