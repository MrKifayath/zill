import { ease } from './easing';
import type { gpu } from './glass';

const poses = [
  { x: 0.51, y: 0.55, pitch: -0.24, roll: 0.36, beam: -10 },
  { x: 0.36, y: 0.62, pitch: -0.22, roll: -0.14, beam: 8 },
  { x: 0.43, y: 0.54, pitch: -0.28, roll: -0.35, beam: 13 },
  { x: 0.63, y: 0.465, pitch: -0.32, roll: 0.52, beam: -18 },
];

// Only the visible strip of glass needs a drawing buffer. The camera
// projects a wider field on phones so both tips stay outside the crop.
export function workPane(host: HTMLElement, signal: AbortSignal) {
  const pane = host.querySelector<HTMLElement>('.work-pane')!;
  const canvas = pane.querySelector('canvas')!;
  let renderer: ReturnType<typeof gpu> | undefined;
  let started = false, compact = false, frame = 0;
  let current = 0, target = 0, offset = 0;
  let showing = false;

  function draw(lift: number) {
    offset = lift;
    const pose = poses[current % poses.length];
    pane.dataset.project = String(current);
    pane.style.setProperty('--beam', pose.beam + lift * 6 + 'deg');
    pane.style.setProperty('--beam-y', (pose.y - 0.55) * 100 + '%');
    pane.style.transform = 'translateY(' + lift * 100 + '%)';
    pane.style.opacity = String(1 - ease((Math.abs(lift) - 0.22) / 0.45));
    if (!renderer) {
      pane.style.backgroundPosition = (1 - pose.x) * 100 + '% ' + (1 - pose.y) * 100 + '%';
      return;
    }
    const width = 430 / 2.13;
    const height = compact ? 300 : 238;
    renderer.draw({
      width, height, cx: width * (pose.x - lift * 0.15),
      cy: height * (compact ? pose.y - 0.05 : pose.y),
      pitch: pose.pitch, yaw: lift * 0.23, roll: pose.roll - lift * 0.17,
      open: 1, fold: 1, spin: 0, press: 0, distance: 6420, focal: 6400,
    });
    pane.toggleAttribute('data-live', true);
  }

  function resize() {
    compact = window.innerWidth <= 720;
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer?.size(w, h, Math.min(2, devicePixelRatio));
    draw(offset);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  function fallback() {
    renderer?.dispose();
    renderer = undefined;
    pane.removeAttribute('data-live');
  }
  async function activate() {
    started = true;
    try {
      const { gpu } = await import('./glass');
      if (signal.aborted) return;
      // This pane renders on demand. Keep its last frame for the project transition.
      const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
      if (!gl || gl.isContextLost()) return;
      renderer = gpu(canvas, gl, 1);
      resize();
    } catch {
      fallback();
    }
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallback();
  }, { signal });
  canvas.addEventListener('webglcontextrestored', activate, { signal });

  // The pane follows the photograph. Advancing carries both upwards,
  // returning carries both downwards. Swap geometry outside the mask.
  function exchange(next: number) {
    target = next;
    if (target === current || frame) return;
    const direction = Math.sign(target - current);
    const start = performance.now();
    function tick(time: number) {
      const elapsed = Math.max(0, time - start);
      if (elapsed < 165) {
        draw(-direction * 0.68 * ease(elapsed / 165));
      } else if (elapsed < 435) {
        current = target;
        draw(direction * 0.68 * (1 - (elapsed - 165) / 270) ** 3);
      } else {
        frame = 0;
        draw(0);
        if (current !== target) exchange(target);
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    fallback();
  });

  return (progress: number, visible: boolean, reduced: boolean) => {
    const pending = Math.round(progress);
    if (visible && !started) void activate();
    if (!visible || !showing || reduced) {
      cancelAnimationFrame(frame);
      frame = 0;
      current = target = pending;
      if (visible && (!showing || offset || pane.dataset.project !== String(current))) draw(0);
      showing = visible;
      return;
    }
    // The project image fills its frame over the last 8.5% of travel.
    if (Math.abs(progress - pending) <= 0.085) exchange(pending);
  };
}
