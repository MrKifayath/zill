// Start each fresh visit in full motion. Keep an explicit choice across
// client-side route changes without restoring a stale setting on reload.
class Playback extends EventTarget {
  matches = false;
  constructor(public override: string | null) {
    super();
    this.matches = override === 'reduce';
  }
  apply() {
    document.documentElement.toggleAttribute('data-full-motion', !this.matches);
    document.documentElement.toggleAttribute('data-reduced-motion', this.matches);
  }
  toggle() {
    if (this.override) {
      const url = new URL(location.href);
      url.searchParams.delete('motion');
      this.override = null;
      history.replaceState(history.state, '', url);
    }
    this.matches = !this.matches;
    this.apply();
    this.dispatchEvent(new Event('change'));
  }
}
let playback: Playback | undefined;
export function motionPreference() {
  const override = new URLSearchParams(location.search).get('motion');
  if (playback?.override !== override) playback = new Playback(override);
  playback.apply();
  return playback;
}
