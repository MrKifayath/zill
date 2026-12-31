import { renderer, type Painter } from './renderer';
import type { motionPreference } from '../motionPreference';

export type Playback = ReturnType<typeof motionPreference>;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// Keep static cover artwork visible until the shader and its textures are ready.
export function surface(
  canvas: HTMLCanvasElement,
  scene: 'seam' | 'gallery' | 'reed',
  images: string[],
  signal: AbortSignal,
  ready: () => void,
  fallback?: () => void,
): Painter {
  let draw: Painter | undefined;
  let dispose = () => {};
  async function load() {
    const gallery = scene === 'gallery';
    const gl = canvas.getContext('webgl2', {
      alpha: gallery,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
    });
    if (!gl) {
      fallback?.();
      return;
    }
    const [source, ...textures] = await Promise.all([
      fetch('/zill/' + scene + '.glsl', { signal }).then((r) => {
        if (!r.ok) throw Error(scene);
        return r.text();
      }),
      ...images.map(async (src) => {
        const im = new Image();
        im.fetchPriority = gallery ? 'low' : 'high';
        im.src = src;
        await im.decode();
        return im;
      }),
    ]);
    if (signal.aborted) return;

    const gpu = renderer(gl, scene, source, textures);
    dispose = () => {
      gpu.dispose();
      delete canvas.dataset.ready;
      draw = undefined;
    };
    draw = (values) => {
      gpu.draw(values, canvas.clientWidth, canvas.clientHeight, devicePixelRatio);
      if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    };
    ready();
  }
  function start() {
    load().catch((error) => {
      if (!signal.aborted) {
        dispose();
        fallback?.();
        console.warn('Using static ' + scene, error);
      }
    });
  }
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      dispose();
      fallback?.();
    },
    { signal },
  );
  canvas.addEventListener('webglcontextrestored', start, { signal });
  signal.addEventListener('abort', () => dispose(), { once: true });
  start();
  return (values) => draw?.(values);
}

export function mountReed(canvas: HTMLCanvasElement, mode: Playback) {
  const events = new AbortController(),
    { signal } = events;
  let frame = 0,
    tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    down = 0,
    press = 0;
  const parent = canvas.parentElement!;
  const anchor = parent.closest<HTMLElement>('#contact')!;
  function request() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const draw = surface(canvas, 'reed', [], signal, request);
  function update() {
    frame = 0;
    const rect = anchor.getBoundingClientRect();
    if (rect.top >= innerHeight || rect.bottom <= 0) return;
    const entry = mode.matches ? 1 : ease((innerHeight - rect.top) / (0.97 * innerHeight));
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    press += (down - press) * 0.12;
    draw({ pointer: mode.matches ? [0, 0] : [x, y], hold: mode.matches ? 0 : press, scroll: entry });
    if (!mode.matches && Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(press - down) > 0.001) request();
  }
  parent.addEventListener(
    'pointermove',
    (e) => {
      const r = parent.getBoundingClientRect();
      tx = (e.clientX / r.width) * 2 - 1;
      ty = 1 - (2 * (e.clientY - r.top)) / r.height;
      request();
    },
    { signal },
  );
  parent.addEventListener(
    'pointerleave',
    () => {
      tx = ty = down = 0;
      request();
    },
    { signal },
  );
  const plan = parent.querySelector('.zButton')!;
  plan.addEventListener(
    'pointerenter',
    () => {
      down = 1;
      request();
    },
    { signal },
  );
  plan.addEventListener(
    'pointerleave',
    () => {
      down = 0;
      request();
    },
    { signal },
  );
  window.addEventListener('resize', request, { signal });
  window.addEventListener('scroll', request, { signal, passive: true });
  mode.addEventListener('change', request, { signal });
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
  };
}
