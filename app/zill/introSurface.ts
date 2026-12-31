import { surface } from './optics';
import type { Painter, Values } from './renderer';

declare global {
  interface Window {
    zillOpening?: { canvas: HTMLCanvasElement; worker: Worker; timeout: number };
  }
}

export function introSurface(
  hero: HTMLElement,
  signal: AbortSignal,
  ready: () => void,
  fallback: () => void,
) {
  const field = '/zill/media/field.webp';
  const warm = window.zillOpening;
  delete window.zillOpening;
  if (warm) clearTimeout(warm.timeout);
  function attach(el = document.createElement('canvas')) {
    el.setAttribute('aria-hidden', 'true');
    hero.prepend(el);
    return el;
  }
  let canvas = attach(warm?.canvas);
  let worker: Worker | undefined;
  let main: Painter | undefined;
  let active = false;
  signal.addEventListener(
    'abort',
    () => {
      worker?.terminate();
      canvas.remove();
    },
    { once: true },
  );
  function startFallback() {
    if (signal.aborted || main) return;
    worker?.terminate();
    worker = undefined;
    canvas.remove();
    canvas = attach();
    main = surface(canvas, 'seam', [field], signal, ready, fallback);
  }
  async function start() {
    if (!canvas.transferControlToOffscreen || !window.Worker || !window.createImageBitmap)
      return startFallback();
    worker = warm?.worker ?? new Worker('/zill/graphics.js', { type: 'module' });
    worker.onerror = startFallback;
    worker.onmessage = ({ data }) => {
      if (!worker || signal.aborted) return;
      if (data === 'ready') {
        // Avoid a flash of the static mark between the first two worker messages.
        canvas.dataset.pending = 'true';
        active = true;
        ready();
      }
      if (data === 'painted') {
        canvas.dataset.ready = 'true';
        delete canvas.dataset.pending;
      }
      if (data === 'fallback') startFallback();
    };
    if (!warm) {
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: offscreen }, [offscreen]);
    }
    const img = new Image();
    img.fetchPriority = 'high';
    img.src = field;
    // ImageBitmap uploads ignore UNPACK_FLIP_Y_WEBGL. Flip during decoding instead.
    const [source, image] = await Promise.all([
      fetch('/zill/seam.glsl', { signal }).then((r) => {
        if (!r.ok) throw Error('Shader unavailable');
        return r.text();
      }),
      img.decode().then(() => createImageBitmap(img, { imageOrientation: 'flipY' })),
    ]);
    if (signal.aborted || !worker) {
      image.close();
      return;
    }
    worker.postMessage({ source, image }, [image]);
  }
  start().catch(startFallback);
  return (values: Values, width: number, height: number) => {
    if (main) return main(values);
    if (active)
      worker?.postMessage({
        values,
        width,
        height,
        dpr: devicePixelRatio,
      });
  };
}
