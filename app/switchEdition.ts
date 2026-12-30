import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { motionPreference } from './motionPreference';

// Capture the live glass before unmounting its renderer. Both directions use
// the actual pointer location, or the center of the key-activated control.
export async function switchEdition(event: MouseEvent<HTMLButtonElement>) {
  const root = document.documentElement;
  if (root.hasAttribute('data-shifting')) return;
  const mode = motionPreference();
  const rect = event.currentTarget.getBoundingClientRect();
  const x = event.detail ? event.clientX : rect.left + rect.width / 2;
  const y = event.detail ? event.clientY : rect.top + rect.height / 2;
  const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  const center = x + 'px ' + y + 'px';
  root.dataset.shifting = mode.matches ? 'full' : 'quiet';
  root.style.setProperty('--press', center);
  root.style.setProperty('--reach', radius + 48 + 'px');
  let applied = false;
  function swap() {
    if (applied) return;
    applied = true;
    // A stale section fragment would otherwise scroll the incoming layout.
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    window.scrollTo({top: 0, behavior: 'instant'});
    flushSync(() => mode.toggle());
    document.querySelector<HTMLButtonElement>('.motion-toggle')?.focus({preventScroll:true});
  }

  let veil: HTMLDivElement | undefined;
  try {
    if (!mode.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      swap();
    } else if (document.startViewTransition) {
      await document.startViewTransition(async () => {
        swap();
        // Include the new sculpture in the snapshot even on the first switch.
        const art = document.querySelector<HTMLImageElement>('.night-torus');
        if (art) await Promise.race([
          art.decode().catch(() => {}),
          new Promise(resolve => setTimeout(resolve, 220)),
        ]);
      }).finished;
    } else {
      // Older engines have no page snapshots. Cover the switch with a single
      // wash in the incoming colour, without duplicating interactive content.
      veil = document.createElement('div');
      veil.className = 'edition-wash';
      veil.setAttribute('aria-hidden','true');
      document.body.append(veil);
      await veil.animate([
        {clipPath: 'circle(0px at ' + center + ')'},
        {clipPath: 'circle(' + radius + 'px at ' + center + ')'},
      ], {duration: 410, easing: 'ease-in-out', fill: 'forwards'}).finished;
      swap();
      await veil.animate([{opacity: 1}, {opacity: 0}], {duration: 200}).finished;
    }
  } finally {
    swap();
    veil?.remove();
    delete root.dataset.shifting;
    root.style.removeProperty('--press');
    root.style.removeProperty('--reach');
  }
}
