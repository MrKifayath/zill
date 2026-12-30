import { clamp, ease, type Playback } from './optics';

// Sample the same curved horizon as gallery.glsl. Its centre reaches halfway
// before the edges, especially in landscape.
function covered(front: number, aspect: number) {
  if (front < 0.38) return false;
  if (front > 0.49) return true;
  const span = 0.55 + 0.45 * ease((aspect - 0.48) / 0.9);
  const rail = aspect < 0.91 ? 0.369 : 0.395;
  let area = 0;
  for (let i = 0; i < 24; i++) {
    const dx = (i + 0.5) / 24 - 0.5;
    const lens = ease((Math.abs(dx) - 0.315) / 0.235) ** 2;
    const x = span * (dx + Math.sign(dx) * (0.015 * lens - 0.037 * lens * lens));
    const line =
      1.19 -
      1.74 * front +
      (0.27 + 0.53 * Math.sin(front * Math.PI)) * x * x +
      0.05 * Math.sin(x * 5 + front * 4);
    const bend = 0.34 * span * lens;
    area += 1 - clamp((line - rail * bend) / (1 - bend));
  }
  return area >= 12;
}

export function workSnap(mode: Playback, signal: AbortSignal, request: () => void) {
  let previousY = window.scrollY;
  let armed = false,
    jumping = false;
  type Stop = 'work' | 'services' | 'studio' | 'servicesEnd';
  let ride: { from: number; start: number; last: number; stop: Stop; direction: number } | undefined;
  let lastWheel = -Infinity;
  // Only consume the remaining ticks of the gesture that started this snap.
  // A new gesture, a reversal, horizontal scrolling or zoom always belongs to the user.
  function absorbTail(event: WheelEvent) {
    if (
      !ride ||
      event.ctrlKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
      (event.target instanceof Element && event.target.closest('.zTray,dialog'))
    )
      return;
    if (performance.now() - lastWheel > 160 || event.deltaY * ride.direction < 0) {
      interrupt();
      return;
    }
    if (event.cancelable) event.preventDefault();
  }
  const interrupt = () => {
    window.removeEventListener('wheel', absorbTail, true);
    ride = undefined;
    armed = false;
  };
  const manual = () => {
    jumping = false;
  };
  document.addEventListener(
    'click',
    (e) => {
      if (!e.defaultPrevented && (e.target as Element).closest('a[href^="#"]')) {
        interrupt();
        jumping = true;
      }
    },
    { signal },
  );
  window.addEventListener('scrollend', manual, { signal });
  window.addEventListener(
    'wheel',
    (e) => {
      manual();
      lastWheel = performance.now();
      if (ride && e.deltaY * ride.direction < 0) interrupt();
    },
    { passive: true, signal },
  );
  window.addEventListener(
    'pointerdown',
    () => {
      manual();
      interrupt();
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    () => {
      manual();
      interrupt();
    },
    { signal },
  );
  window.addEventListener('resize', interrupt, { signal });
  mode.addEventListener('change', interrupt, { signal });

  return (
    now: number,
    front: number,
    aspect: number,
    destination: number,
    servicesTop: number,
    studioTop: number,
  ) => {
    const y = window.scrollY;
    // Anchors stay in document flow. A tall section can scroll freely
    // until the leading edge of its successor crosses the viewport centre.
    const last = previousY;
    previousY = y;
    if (mode.matches || jumping || document.querySelector('dialog[open]')) {
      if (ride || armed) interrupt();
      return;
    }
    const half = innerHeight / 2;
    const stops = {
      work: destination,
      services: servicesTop,
      studio: studioTop,
      // For tall Services grids, return to the last screen, leaving every tile reachable.
      servicesEnd: Math.max(servicesTop, studioTop - innerHeight),
    };
    const forward = (top: number) => last < top - half && y >= top - half && y < top - 0.5;
    // Re-evaluate a new gesture even if it arrived on the last easing frames.
    if (ride && (y - ride.last) * ride.direction < -2) interrupt();
    if (y >= destination) armed = false;
    if (!ride && front < 0.36) armed = true;
    if (!ride) {
      let stop: Stop | undefined;
      if (forward(studioTop)) stop = 'studio';
      else if (
        last > studioTop - half &&
        y <= studioTop - half &&
        y > stops.servicesEnd + 0.5 &&
        last <= studioTop + half
      )
        stop = 'servicesEnd';
      else if (forward(servicesTop)) stop = 'services';
      else if (armed && y < destination && covered(front, aspect)) stop = 'work';
      if (!stop) return;
      armed = false;
      ride = { from: y, last: y, start: now, stop, direction: Math.sign(stops[stop] - y) };
      if (stop !== 'work')
        window.addEventListener('wheel', absorbTail, { capture: true, passive: false, signal });
    }
    const end = stops[ride.stop];
    const dir = ride.direction;
    const delta = (y - ride.last) * dir;
    if (delta > innerHeight * 0.8 || (ride.stop === 'work' && y >= end)) {
      interrupt();
      return;
    }
    const t = clamp((now - ride.start) / (ride.stop === 'work' ? 860 : 720));
    const interpolated = ride.from + (end - ride.from) * (1 - (1 - t) ** 4 * (1 + 4 * t));
    // Let native touch momentum advance the motion, but never overrun the selected section.
    const position =
      dir > 0 ? Math.min(end, Math.max(y, interpolated)) : Math.max(end, Math.min(y, interpolated));
    window.scrollTo({ top: position, behavior: 'instant' });
    previousY = ride.last = window.scrollY;
    if (t === 1) interrupt();
    else request();
  };
}

export function dimensions(width: number, height: number) {
  const aspect = width / height;
  const portrait = aspect < 0.91;
  const angle = portrait ? 0.148 : Math.min(0.144, 0.174 / aspect);
  const card = Math.min(height * (portrait ? 0.295 : 0.342), width * (portrait ? 0.412 : 0.219));
  // Two steps to the outer card's centre on desktop. A quarter of its
  // width remains inside the frame. On phones the side centres meet the edges.
  const pitch = portrait ? width * 0.495 : ((width * 0.498 + card * 0.245) * angle) / Math.sin(2 * angle);
  return { pitch, angle, card, axis: portrait ? 0.369 : 0.395 };
}
