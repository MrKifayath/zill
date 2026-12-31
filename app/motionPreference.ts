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
}
let playback: Playback | undefined;
export function motionPreference() {
  const override = new URLSearchParams(location.search).get('motion');
  if (playback?.override !== override) playback = new Playback(override);
  playback.apply();
  return playback;
}
