// The hero, scroll driver and process scenes share one playback setting.
// URL overrides are temporary. Only the visitor's button saves a choice.
class Playback extends EventTarget {
  matches = false;
  explicitFull = false;

  constructor(public override: string | null) {
    super();
    this.matches = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const saved = localStorage.getItem('studio-motion');
      if (saved === 'reduce' || saved === 'full') this.matches = saved === 'reduce';
      this.explicitFull = saved === 'full';
    } catch {
      // Storage is optional in private or embedded browsers.
    }
    if (override === 'full' || override === 'reduce') {
      this.matches = override === 'reduce';
      this.explicitFull = override === 'full';
    }
  }

  apply() {
    document.documentElement.toggleAttribute('data-full-motion', !this.matches);
    document.documentElement.toggleAttribute('data-reduced-motion', this.matches);
  }

  toggle() {
    // A deliberate choice supersedes a temporary preview URL, even on reload.
    if (this.override === 'full' || this.override === 'reduce') {
      const url = new URL(location.href);
      url.searchParams.delete('motion');
      this.override = null;
      history.replaceState(history.state, '', url);
    }
    this.matches = !this.matches;
    this.explicitFull = !this.matches;
    this.apply();
    try {
      localStorage.setItem('studio-motion', this.matches ? 'reduce' : 'full');
    } catch {
      // The in-memory preference still applies until the page is reloaded.
    }
    this.dispatchEvent(new Event('change'));
  }
}

let playback: Playback | undefined;
export function readPlayback() {
  const override = new URLSearchParams(location.search).get('motion');
  if (playback?.override !== override) playback = new Playback(override);
  return playback;
}

export function motionPreference() {
  const mode = readPlayback();
  mode.apply();
  return mode;
}
