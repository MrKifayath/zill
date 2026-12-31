import { introSurface } from './introSurface';
import { clamp, ease, type Playback } from './optics';

// Each gesture retains its velocity when the target changes. This is the
// closed-form, critically damped response, in seconds, with zero overshoot.
export class Follower {
  private speed = 0;
  constructor(
    public value: number,
    private readonly rate: number,
  ) {}

  reset(value: number) {
    this.value = value;
    this.speed = 0;
  }

  advance(target: number, seconds: number, rate = this.rate) {
    const gap = this.value - target;
    const impulse = this.speed + gap * rate;
    const decay = Math.exp(-rate * seconds);
    this.value = target + (gap + impulse * seconds) * decay;
    this.speed = (this.speed - impulse * rate * seconds) * decay;
    if (Math.abs(this.value - target) < 0.00015 && Math.abs(this.speed) < 0.003) this.reset(target);
    return this.value;
  }
}

// Evaluate a CSS timing curve on the same clock as the WebGL passes.
function timing(x1: number, y1: number, x2: number, y2: number) {
  const cubic = (u: number, a: number, b: number) =>
    u * (3 * a * (1 - u) ** 2 + 3 * b * (1 - u) * u + u * u);
  return (t: number) => {
    if (t <= 0 || t >= 1) return clamp(t);
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 16; i++) {
      const u = (lo + hi) / 2;
      if (cubic(u, x1, x2) < t) lo = u;
      else hi = u;
    }
    return cubic((lo + hi) / 2, y1, y2);
  };
}

const duration = 2470;
const hinge = 0.298;
const align = timing(0.38, 0.02, 0.14, 1);
const turn = timing(0.58, 0.01, 0.21, 1);
const spread = timing(0.31, 0.05, 0.12, 1);
export const lift = timing(0.24, 0.93, 0.19, 1);
const rise = timing(0.3, 0.07, 0.52, 1);
const reveal = timing(0.48, 0.005, 0.12, 1);

export function blueHour(scroll: number) {
  return rise(scroll / 0.898);
}

export function mountIntro(
  hero: HTMLElement,
  mode: Playback,
  signal: AbortSignal,
  request: () => void,
  warmCovers: () => void,
) {
  const hold = hero.querySelector<HTMLButtonElement>('.zHold')!;
  const dock = document.querySelector<HTMLElement>('.zDock')!;
  const cues: [HTMLElement, number, number][] = [
    [dock, 490, 940],
    [hero.querySelector('.zBase a')!, 955, 860],
    [hold, 1030, 900],
  ];
  hero.querySelectorAll<HTMLElement>('h1 .zWord').forEach((word, i) => {
    cues.push([word, 625 + i * 64, 850]);
  });
  let ready = false;
  let elapsed = 0;
  let last = 0;
  let started = false;
  let contact: { id: number; x: number; y: number; onButton: boolean } | undefined;
  let timer: number | undefined;
  const scan = new Follower(hinge, 17),
    width = new Follower(0, 13),
    holdForce = new Follower(0, 15);
  let targetX = hinge,
    targetY = 0,
    targetPressure = 0;
  let lastScroll = 0;
  let waitingForInput = true;

  function skip() {
    elapsed = duration;
    request();
  }
  // A slow GPU or a missing texture must never hold up the navigation.
  // Use the CSS clock to include time spent waiting for hydration.
  const opening = hero
    .querySelector('.zMark')!
    .getAnimations()
    .find((animation) => animation instanceof CSSAnimation && animation.animationName === 'zWaiting');
  const mounted = performance.now();
  const age = () => Number(opening?.currentTime ?? performance.now() - mounted);
  const deadline = window.setTimeout(skip, Math.max(0, 2700 - age()));
  const glass = introSurface(
    hero,
    signal,
    () => {
      ready = true;
      warmCovers();
      clearTimeout(deadline);
      request();
    },
    () => {
      ready = false;
      warmCovers();
      clearTimeout(deadline);
      skip();
    },
  );

  function release() {
    clearTimeout(timer);
    contact = undefined;
    targetPressure = 0;
    request();
  }
  function reset() {
    targetX = hinge;
    targetY = 0;
    release();
  }
  function track(event: PointerEvent) {
    const box = hero.getBoundingClientRect();
    const aspect = box.width / box.height;
    const narrow = aspect < 0.93;
    // Work in the same coordinates as seam.glsl. Compensate for the tilt of
    // the glass so that a fingertip over a stem lands on that exact stem.
    const width = narrow ? aspect * 0.82 : Math.min(0.825, aspect * 0.61);
    const px = (event.clientX - box.left - box.width / 2) / box.height;
    const py = 0.5 - (event.clientY - box.top) / box.height;
    const axis = (px + 0.081 * (py - (narrow ? 0.04 : 0.022))) / width;
    targetX = Math.max(-0.535, Math.min(0.535, axis));
    targetY = clamp(py + 0.5) * 2 - 1;
    request();
  }
  hero.addEventListener(
    'pointerdown',
    (event) => {
      if (
        mode.matches ||
        !event.isPrimary ||
        event.button !== 0 ||
        (event.target as Element).closest('a')
      )
        return;
      const onButton = hold.contains(event.target as Node);
      contact = { id: event.pointerId, x: event.clientX, y: event.clientY, onButton };
      if (!onButton) track(event);
      if (event.pointerType === 'touch' && !onButton) {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          targetPressure = 1;
          request();
        }, 250);
      } else {
        targetPressure = 1;
        request();
      }
    },
    { signal },
  );
  hero.addEventListener(
    'pointermove',
    (event) => {
      if (mode.matches || !event.isPrimary || contact?.onButton) return;
      if ((event.target as Element).closest('a,button')) return;
      if (event.pointerType === 'touch') {
        if (!contact || event.pointerId !== contact.id) return;
        if (Math.hypot(event.clientX - contact.x, event.clientY - contact.y) < 5) return;
        clearTimeout(timer);
        targetPressure = 0;
      }
      track(event);
    },
    { signal },
  );
  hero.addEventListener(
    'pointerleave',
    (event) => {
      if (event.pointerType !== 'touch' && !contact) reset();
    },
    { signal },
  );
  window.addEventListener(
    'pointerup',
    (event) => {
      if (contact?.id !== event.pointerId) return;
      if (event.pointerType === 'touch' || !hero.matches(':hover')) reset();
      else release();
    },
    { signal },
  );
  window.addEventListener(
    'pointercancel',
    (event) => {
      if (contact?.id === event.pointerId) reset();
    },
    { signal },
  );
  window.addEventListener('blur', reset, { signal });
  const isPress = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';
  hold.addEventListener(
    'keydown',
    (event) => {
      if (!isPress(event)) return;
      event.preventDefault();
      if (event.repeat) return;
      targetPressure = 1;
      request();
    },
    { signal },
  );
  hold.addEventListener(
    'keyup',
    (event) => {
      if (isPress(event)) release();
    },
    { signal },
  );
  hold.addEventListener('blur', release, { signal });
  // The same mark returns to the homepage elsewhere. At the top it lets a
  // visitor replay the entrance without adding review controls to the site.
  const home = dock.querySelector<HTMLAnchorElement>('.zMark')!;
  home.addEventListener(
    'click',
    (event) => {
      if (
        !ready ||
        mode.matches ||
        window.scrollY > 1 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      reset();
      elapsed = last = 0;
      scan.reset(hinge);
      width.reset(0);
      holdForce.reset(0);
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      last = 0;
      reset();
    },
    { signal },
  );
  mode.addEventListener('change', reset, { signal });
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(deadline);
      clearTimeout(timer);
      dock.style.removeProperty('--dock-enter');
    },
    { once: true },
  );

  return function render(
    now: number,
    scroll: number,
    visible: boolean,
    front: number,
    heroWidth: number,
    heroHeight: number,
  ) {
    if (document.hidden) return;
    const quiet = mode.matches;
    if (quiet || !visible || (!started && scroll > 0)) elapsed = duration;
    if (!ready && elapsed < duration) return;

    // Cap the first step after an idle interval. A new pointer position
    // shouldn't inherit all the time spent waiting for input.
    const delta = last ? Math.max(0, now - last) : 0;
    const dt = waitingForInput ? Math.min(delta, 16) : Math.min(delta, 80);
    last = now;
    if (started) elapsed = Math.min(duration, elapsed + delta);
    else {
      // Only skip the sequence once the static fallback is already visible.
      if (age() >= 2700) elapsed = duration;
      started = true;
      hero.dataset.started = '';
    }
    if (scroll !== lastScroll && (contact || targetPressure)) reset();
    lastScroll = scroll;
    // Early scrolling takes over without replaying unfinished letters on return.
    elapsed = Math.max(elapsed, duration * ease(scroll / 0.19));
    const exit = ease(scroll / 0.225);
    if (!visible && hero.style.getPropertyValue('--exit') === '1') return;
    for (const [element, delay, length] of cues) {
      const amount = lift((elapsed - delay) / length);
      if (element === dock) {
        dock.style.setProperty('--dock-enter', String(amount));
      } else {
        element.style.setProperty('--enter', String(amount));
      }
    }
    hero.style.setProperty('--exit', String(exit));
    if (!visible || !ready) {
      waitingForInput = true;
      return;
    }
    const seconds = dt / 1000;
    const x = scan.advance(targetX, seconds);
    const y = width.advance(targetY, seconds);
    const pressure = holdForce.advance(targetPressure, seconds);
    const moving = x !== targetX || y !== targetY || pressure !== targetPressure;
    const unroll = (1 - pressure) * (1 - ease(scroll / 0.265));
    const pivot = turn((elapsed - 755) / 1560) * unroll;
    const fan = spread((elapsed - 1125) / 1345) * unroll;
    hero.style.setProperty('--press', String(pressure));
    glass(
      {
        pointer: quiet ? [hinge, 0] : [x, y],
        registration: align((elapsed - 395) / 835),
        pivot,
        fan,
        steer: ease((elapsed - 1370) / 865) * unroll,
        exposure: reveal((elapsed + 30) / 1050),
        front,
        rail: heroWidth / heroHeight < 0.91 ? 0.369 : 0.395,
      },
      heroWidth,
      heroHeight,
    );
    waitingForInput = quiet || (elapsed >= duration && !moving);
    if (!waitingForInput) request();
  };
}
