import { clamp } from './easing';
import { motionPreference } from './motionPreference';
import type { createSunlight } from './sunlight';

export const optics = {
  intensity: 1.12, thickness: .22, speed: .38, distortion: .012, pointerTravel: 29,
  shadowSoftness: 1, shadowOpacity: .25, gold: [1,.86,.38],
  ink: .96, rim: 1, enterMs: 290, leaveMs: 330, clickMs: 470,
};

export function quoteLight(section: HTMLElement) {
  const title = section.querySelector<HTMLElement>('h2')!;
  const button = section.querySelector<HTMLElement>('.pill')!;
  const canvas = section.querySelector('canvas')!;
  const playback = motionPreference();
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => playback.matches || (system.matches && !playback.explicitFull);
  const events = new AbortController(), options = { signal: events.signal };
  let surface: ReturnType<typeof createSunlight> | undefined;
  let visible = false, loading = false, resize = true, over = false, focused = false;
  let previous = 0, raf = 0, clock = 0, changed = -Infinity, clicked = -Infinity;
  let edgePhase = 0;
  let x = .35, y = .4, tx = x, ty = y;
  let hover = 0, activity = 0, amount = 0, onInk = false;
  let moved = -Infinity, impulse = 0, fallbackTimer = 0;
  let lost = false;

  function schedule() {
    if (visible && surface && !lost && !document.hidden && !raf) raf = requestAnimationFrame(draw);
  }
  function respond() {
    changed = performance.now();
    schedule();
  }
  function draw(now: number) {
    raf = 0;
    if (!surface || !visible || document.hidden) return;
    const quiet = reduce();
    const active = over || focused;
    const step = now - previous;
    const interacting = now - changed < 1800 || now - clicked < optics.clickMs;
    if (!interacting && step < (quiet ? 80 : 30) && !resize && !playback.matches) return schedule();
    previous = now;
    // The first frame after idle includes time before the pointer moved.
    // Keep that time out of the attack so the first glint doesn't flash.
    const dt = Math.max(0,Math.min(48,step));
    if (resize) {
      surface.measure();
      resize = false;
    }
    const damp = (ms: number) => 1 - Math.exp(-dt / ms);
    const burst = quiet ? 0 : Math.sin(Math.PI * clamp((now - clicked) / optics.clickMs));
    // Keep the field stationary with reduced motion. Only local brightness
    // varies at the edges. The site's own Reduce motion freezes it entirely.
    const age = Math.max(0,now-changed);
    const settled = quiet && age >= 450;
    const follow = settled ? 1 : damp(quiet ? 32 : 54);
    x += (tx - x) * follow;
    y += (ty - y) * follow;
    const target = onInk ? amount : 0;
    const rise = activity === 0 ? 1 - Math.exp(-Math.min(dt,age+8)/65) : damp(65);
    activity += (target - activity) * (settled ? 1 : target > activity ? rise : damp(quiet ? 85 : 490));
    if (activity < .001 && !target) activity = 0;
    const fade = quiet ? 76 : active ? optics.enterMs : optics.leaveMs;
    hover += (Number(active) - hover) * (settled ? 1 : damp(fade));
    if (!quiet) clock += dt * .001 * optics.speed;
    if (!playback.matches) edgePhase += Math.min(100,step)*.001*(quiet ? .72 : 1.24);
    // Only movement adds energy. Parking the mouse on empty space returns
    // exactly to ambient, independently of the ink and button hover state.
    const wake = impulse * clamp(1-Math.max(0,now-moved)/(quiet ? 410 : 1350));
    surface.render(clock,x,y,activity,hover,burst,interacting,step,wake,edgePhase,quiet);
    if ((!settled || !playback.matches) && section.dataset.renderer === 'webgl') schedule();
  }

  function reset() {
    previous = performance.now() - 45;
    section.toggleAttribute('data-lit', visible && !reduce());
    schedule();
  }
  const near = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting || loading || surface) return;
    loading = true;
    try {
      const texture = new Image();
      texture.src = '/art/quote-caustic.webp';
      const [module] = await Promise.all([import('./sunlight'), texture.decode(), document.fonts.ready]);
      if (events.signal.aborted) return;
      surface = module.createSunlight(canvas, title, button, texture, optics);
      reset();
    } catch {
      if (events.signal.aborted) return;
      section.dataset.renderer = 'fallback';
      near.disconnect();
    }
  }, { rootMargin: '650px' });
  near.observe(section);
  const observer = new IntersectionObserver(([entry]) => {
    // Contact can share a fractional pixel of the viewport with Pricing.
    // IntersectionObserver reports even a zero-area edge contact as visible.
    visible = entry.intersectionRatio >= .003;
    if (!visible) {
      cancelAnimationFrame(raf);
      raf = hover = amount = activity = impulse = 0;
      moved = -Infinity;
      over = focused = onInk = false;
      surface?.clearWake();
    } else focused = button.matches(':focus-visible');
    reset();
  }, { threshold: .003 });
  observer.observe(section);
  const sizes = new ResizeObserver(() => { resize = true; schedule(); });
  for (const element of [section,title,button]) sizes.observe(element);
  function point(e: PointerEvent) {
    const rect = section.getBoundingClientRect();
    tx = clamp((e.clientX - rect.left)/rect.width);
    ty = clamp((e.clientY - rect.top)/rect.height);
    const touch = e.pointerType === 'touch';
    const now = performance.now();
    if (now-moved > (reduce() ? 410 : 1350) && activity < .01) { x = tx; y = ty; }
    amount = touch ? .38 : 1;
    if (e.type === 'pointermove' || e.type === 'pointerdown') {
      moved = now;
      impulse = amount;
    }
    onInk = !touch && e.target instanceof Element && !!e.target.closest('h2,p');
    if (section.dataset.renderer === 'fallback') {
      // With no GPU, brighten the stationary projections nearest the stroke.
      section.style.setProperty('--spill',String(.22+.32*Math.abs(tx+ty-1)));
      clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(() => section.style.removeProperty('--spill'),140);
      const bounds = title.getBoundingClientRect();
      const u = clamp((e.clientX-bounds.left)/bounds.width);
      section.style.setProperty('--pointer-ink', (u-.2)/.6*100+'%');
      section.toggleAttribute('data-ink', onInk);
    }
    respond();
  }
  section.addEventListener('pointerenter',point,options);
  section.addEventListener('pointermove',point,options);
  section.addEventListener('pointerdown',point,options);
  function leave() {
    amount = 0;
    over = onInk = false;
    section.removeAttribute('data-ink');
    respond();
  }
  section.addEventListener('pointerleave',leave,options);
  section.addEventListener('pointercancel',leave,options);
  window.addEventListener('blur',leave,options);
  button.addEventListener('pointerenter',e => { over = e.pointerType !== 'touch'; point(e); },options);
  button.addEventListener('pointerleave',() => { over = false; respond(); },options);
  button.addEventListener('focus',() => { focused = button.matches(':focus-visible'); respond(); },options);
  button.addEventListener('blur',() => { focused = false; respond(); },options);
  button.addEventListener('click',() => { clicked = performance.now(); schedule(); },options);
  playback.addEventListener('change',reset,options);
  system.addEventListener('change',reset,options);
  document.addEventListener('visibilitychange', reset, options);
  document.fonts.addEventListener('loadingdone', () => { resize = true; schedule(); }, options);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
    section.dataset.renderer = 'fallback';
  },options);
  canvas.addEventListener('webglcontextrestored', () => { lost = false; resize = true; reset(); },options);
  return () => {
    events.abort();
    near.disconnect();
    observer.disconnect();
    sizes.disconnect();
    clearTimeout(fallbackTimer);
    cancelAnimationFrame(raf);
    surface?.dispose();
    delete section.dataset.renderer;
  };
}
