import { clamp, ease } from './easing';
import { floor, software } from './optics';
import { winding } from './flight';

export type View = {
  origin?: { x: number; y: number; width: number; height: number; diameter: number };
  width: number;
  height: number;
  cx: number;
  cy: number;
  pitch: number;
  yaw: number;
  roll: number;
  spin: number;
  press: number;
  distance: number;
  focal: number;
  open: number;
  fold: number;
};
export type Ring = ReturnType<typeof createRing>;
const landing = 2040;
const duration = 3520;
const count = 42;

// Face the viewer before moving the lens through the opening. Both layers
// use the same camera projection so the photograph tracks the inner rim.
export function portalCamera(progress: number) {
  const offset = 1 - ease(progress / 0.23);
  const approach = progress * ease((progress - 0.16) / 0.41);
  const distance = 6400 * (1 - approach) ** 1.7 + 20;
  const scale = 1 - 0.06 * (1 - offset) * (1 - ease((progress - 0.2) / 0.24));
  return { offset, distance, scale, magnification: scale * 6400 / distance };
}

export function createRing(host: HTMLElement, assemble: boolean, limited: boolean) {
  const reel = host.closest('.reel')!;
  const stage = reel.querySelector<HTMLElement>('.stage')!;
  const drag = host.querySelector<HTMLButtonElement>('.drag')!;
  const box = host.querySelector<HTMLElement>('.artbox')!;
  const shadow = floor(host.querySelector<HTMLCanvasElement>('.floor')!);
  const canvas = host.querySelector<HTMLCanvasElement>('.glass')!;
  const backup = host.querySelector<HTMLCanvasElement>('.cpu')!;
  const events = new AbortController(),
    options = { signal: events.signal };
  const cpu = software(backup, count);
  let renderer = cpu;
  let sized: typeof renderer | undefined;
  let density = 0;
  let margin = 0;
  let progress = 0,
    sweep = 0,
    width = 0,
    height = 0,
    visibleHeight = 0,
    base = 0,
    x = 0,
    y = 0;
  let frame = 0,
    last = 0,
    dead = false,
    elapsed = assemble ? 0 : duration;
  let yaw = 0,
    pitch = 0,
    spin = 0,
    velocity = 0,
    press = 0;
  let goalX = 0,
    goalY = 0,
    goalSpin = 0,
    dx = 0,
    dy = 0,
    down = false,
    previousX = 0;
  let idleTime = 0;
  let resting = false;
  let preparing = assemble;

  const schedule = () => {
    if (resting) {
      cancelAnimationFrame(frame);
      frame = 0;
      resting = false;
    }
    if (!dead && !frame && !document.hidden) frame = requestAnimationFrame(render);
  };
  // An early scroll can finish assembly before the underline finishes drawing.
  // Let the text complete independently, then drop the one-shot styles.
  reel.addEventListener(
    'animationend',
    (event) => {
      if ((event as AnimationEvent).animationName === 'draw-line') reel.removeAttribute('data-landed');
    },
    options,
  );
  function finish() {
    preparing = false;
    elapsed = duration;
    delete document.body.dataset.opening;
  }
  function render(time: number) {
    frame = 0;
    resting = false;
    if (dead || !width || document.hidden) return;
    // The timeline follows the clock. Cap only the physics integration step.
    const delta = last ? Math.max(0, time - last) : 0;
    const dt = Math.min(54, delta);
    last = time;
    const p = progress;
    const wipe = sweep > 0 && sweep < 1;
    // If a visitor scrolls early, let the fins finish opening continuously.
    if (elapsed < duration && (p >= 0.23 || wipe)) finish();
    const hidden = p > 0.84 && !wipe;
    host.style.visibility = hidden ? 'hidden' : 'visible';
    host.style.zIndex = wipe ? '22' : '2';
    if (hidden) return;
    if (p > 0) preparing = false;
    if (!preparing && elapsed < duration) {
      elapsed = Math.max(elapsed + delta * (p > 0 ? 3 : 1.65), duration * ease(p / 0.23));
      if (elapsed >= duration) finish();
      else if (elapsed >= landing && document.body.dataset.opening !== 'landing') {
        document.body.dataset.opening = 'landing';
        reel.setAttribute('data-landed', '');
      }
    }
    // Ease the feed in and out while maintaining a steady rhythm mid-flight.
    const t = clamp((elapsed - 280) / 2220);
    const ramp = 0.15;
    const open = (t < ramp ? t*t/(2*ramp) : t > 1-ramp
      ? 1-ramp-(1-t)**2/(2*ramp) : t-ramp/2) / (1-ramp);
    const fold = ease((open - 0.42) / 0.51);
    const camera = portalCamera(p);
    const damp = 1 - Math.exp(-dt / (down ? 50 : 155));
    yaw += (goalX - yaw) * damp;
    pitch += (goalY - pitch) * damp;
    if (!down) {
      goalSpin += velocity * dt;
      velocity *= Math.exp(-dt / 285);
    }
    spin += (goalSpin - spin) * damp;
    press += ((down ? 1 : 0) - press) * damp;
    const zoom = 0.78 + 0.22 * ease((open - 0.44) / 0.56);
    const size = base * zoom * camera.scale;
    const travel = camera.offset;
    // A small change of angle lets the light move across the fins at rest.
    // Preserve the current angle when drag or scroll takes over.
    const breathe = !limited && !wipe && p === 0 && elapsed >= duration && !down;
    if (breathe) idleTime += dt * 0.001;
    const tilt = 0.021 * Math.sin(idleTime * 0.76);
    const view: View = {
      width,
      height,
      open,
      fold,
      spin: spin + winding(open, count),
      press: press * travel,
      cx: width / 2 + x * travel,
      cy: visibleHeight / 2 + y * travel,
      yaw: yaw * travel,
      pitch: (-0.669 + tilt + pitch) * travel,
      roll:
        0.35 +
        0.11 * p +
        (yaw * 0.22 + 0.013 * Math.sin(idleTime * 0.51)) * travel,
      distance: camera.distance,
      focal: size * 6400,
    };
    if (open < 1) {
      view.origin = {
        x: -x * travel, y: y * travel, width, height: visibleHeight,
        diameter: Math.min(width * 0.29, visibleHeight * 0.23, 214) * view.distance / view.focal,
      };
    }
    if (wipe) {
      // The camera crosses the lower arc of the same mesh, close enough
      // for the individual glass faces to span the viewport.
      const scale = Math.max(width / 205, height / 520);
      view.focal = scale * 6420;
      view.distance = 6420;
      view.cx = width * (1.1 - 1.2 * sweep);
      view.cy = height / 2 - 260 * scale;
      view.pitch = 0.05;
      view.roll = 0.14;
      view.yaw = 0;
      view.spin += sweep * 0.28;
      host.style.clipPath =
        'polygon(' +
        [0, 1, 1, 0]
          .map(
            (n, i) => 112 - 268 * sweep + n * 144 + (i < 2 ? 12 : -12) + '% ' + (i < 2 ? 0 : 100) + '%',
          )
          .join(',') +
        ')';
    } else host.style.clipPath = '';
    const contact = ease((open - 0.55) / 0.27);
    shadow(view, size, wipe ? 0 : contact * (1 - ease((p - 0.18) / 0.15)));
    // The near glass goes out of focus while the key and navigation stay sharp.
    const blur = wipe ? 0 : margin / 3 * ease((p - 0.455) / 0.17);
    const filter = blur > 0.02 ? 'blur(' + blur.toFixed(2) + 'px)' : '';
    canvas.style.filter = backup.style.filter = filter;
    const padded = {
      ...view,
      width: width + 2 * margin,
      height: height + 2 * margin,
      cx: view.cx + margin,
      cy: view.cy + margin,
    };
    try {
      renderer.draw(padded);
    } catch (error) {
      if (renderer === cpu) throw error;
      fallback();
      cpu.draw(padded);
    }
    const mode = renderer === cpu ? 'canvas' : 'webgl';
    if (host.dataset.renderer !== mode) host.dataset.renderer = mode;
    if (!host.classList.contains('ready')) host.classList.add('ready');
    const hit = size * (100 + 290 * ease(open / 0.32));
    drag.style.width = 2 * hit + 'px';
    drag.style.height = 2 * hit + 'px';
    drag.style.transform = 'translate(' + (view.cx - hit) + 'px,' + (view.cy - hit) + 'px)';
    drag.disabled = p > 0.05 || wipe || open < 1;
    host.dataset.phase = wipe
      ? 'sweep'
      : p > 0
        ? 'travel'
        : elapsed < 490
          ? 'radial'
          : elapsed < landing
            ? 'fan'
            : elapsed < duration
              ? 'landing'
              : 'hero';
    const moving =
      Math.abs(goalX - yaw) +
        Math.abs(goalY - pitch) +
        Math.abs(goalSpin - spin) +
        Math.abs(press - Number(down)) >
      0.00035;
    if (elapsed < duration || moving || Math.abs(velocity) > 0.000004) schedule();
    else if (breathe) {
      resting = true;
      frame = requestAnimationFrame(rest);
    }
  }
  function rest(time: number) {
    // Keep quiet frames inexpensive. Input can always request the next frame.
    if (time - last >= 32) render(time);
    else frame = requestAnimationFrame(rest);
  }
  function resize() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (document.hidden) return;
    const previousWidth = width,
      previousHeight = height;
    width = host.clientWidth;
    height = host.clientHeight;
    visibleHeight = stage.clientHeight;
    if (!width || !height) return;
    const b = box.getBoundingClientRect();
    base = b.width / 1020;
    x = b.x + 0.402 * b.width - width / 2;
    y = b.y + 0.4615 * b.height - visibleHeight / 2;
    // Draw three blur radii beyond the stage to avoid transparent screen edges.
    margin = Math.ceil(Math.min(60, Math.min(width, height) * 0.055));
    const w = width + 2 * margin, h = height + 2 * margin;
    const ratio = Math.min(1.75, devicePixelRatio, Math.sqrt(2600000 / (w * h)));
    // Reassigning a canvas size clears its pixels, even when it hasn't changed.
    if (
      sized !== renderer ||
      previousWidth !== width ||
      previousHeight !== height ||
      density !== ratio
    ) {
      for (const layer of [canvas, backup]) {
        layer.style.inset = -margin + 'px';
        layer.style.width = w + 'px';
        layer.style.height = h + 'px';
      }
      renderer.size(w, h, ratio);
      sized = renderer;
      density = ratio;
    }
    schedule();
  }
  function fallback() {
    if (dead) return;
    if (renderer !== cpu) renderer.dispose();
    renderer = cpu;
    host.dataset.failed = 'true';
    resize();
  }
  async function activate() {
    try {
      const { gpu } = await import('./glass');
      if (dead || renderer !== cpu) return;
      const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
      if (!gl || gl.isContextLost()) return fallback();
      renderer = gpu(canvas, gl, count);
      delete host.dataset.failed;
      resize();
      // resize queues the first GL draw. Let it compile and present the
      // dial before starting the clock, including on a cold shader cache.
      if (preparing) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    } catch {
      fallback();
    }
  }
  function release() {
    down = false;
    goalX = goalY = 0;
    schedule();
  }
  drag.addEventListener(
    'pointerdown',
    (e) => {
      if (down) return;
      drag.setPointerCapture(e.pointerId);
      down = true;
      previousX = dx = e.clientX;
      dy = e.clientY;
      velocity = 0;
      schedule();
    },
    options,
  );
  drag.addEventListener(
    'pointermove',
    (e) => {
      if (!down) {
        if (!limited && e.pointerType === 'mouse') {
          const rect = drag.getBoundingClientRect();
          goalX = ((e.clientX - rect.x) / rect.width - 0.5) * 0.2;
          goalY = ((e.clientY - rect.y) / rect.height - 0.5) * 0.15;
          schedule();
        }
        return;
      }
      if (!drag.hasPointerCapture(e.pointerId)) return;
      goalX = Math.tanh((e.clientX - dx) / 145) * 0.255;
      goalY = Math.tanh((e.clientY - dy) / 120) * 0.205;
      const shift = (e.clientX - previousX) * 0.005;
      velocity = limited ? 0 : Math.max(-0.002, Math.min(0.002, shift * 0.034));
      goalSpin += shift;
      previousX = e.clientX;
      schedule();
    },
    options,
  );
  drag.addEventListener(
    'pointerleave',
    () => {
      if (!down) release();
    },
    options,
  );
  drag.addEventListener('lostpointercapture', release, options);
  drag.addEventListener(
    'click',
    (e) => {
      if (!e.detail || Math.hypot(e.clientX - dx, e.clientY - dy) < 6) {
        goalSpin += 0.62;
        pitch += 0.18;
        schedule();
      }
    },
    options,
  );
  drag.addEventListener(
    'keydown',
    (e) => {
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const sign = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1;
      goalSpin += 0.37 * sign;
      yaw += 0.19 * sign;
      schedule();
    },
    options,
  );
  drag.addEventListener('pointercancel', release, options);
  window.addEventListener('blur', release, options);
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      fallback();
    },
    options,
  );
  canvas.addEventListener('webglcontextrestored', activate, options);
  function suspend() {
    down = false;
    goalX = goalY = velocity = 0;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  window.addEventListener('pagehide', suspend, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) suspend();
    },
    options,
  );
  resize();
  // Let the small Canvas dial paint before creating the WebGL context.
  const ready = assemble
    ? new Promise<void>((resolve) => requestAnimationFrame(() => resolve())).then(activate)
    : activate();
  if (assemble) {
    // Keep rendering the dial while the GL program warms and the first
    // portal image decodes. Never wait on the rest of the portfolio.
    const keyboard = reel.querySelector<HTMLImageElement>('.preview img');
    const deadline = window.setTimeout(start, 850);
    function start() {
      clearTimeout(deadline);
      if (!preparing || dead) return;
      preparing = false;
      last = 0;
      schedule();
    }
    Promise.allSettled([ready, document.fonts.ready, keyboard?.decode()]).then(start);
  }
  return {
    resize,
    skip() {
      reel.removeAttribute('data-landed');
      finish();
      schedule();
    },
    replay() {
      preparing = false;
      limited = false;
      reel.removeAttribute('data-landed');
      document.body.dataset.opening = 'building';
      elapsed = 0;
      idleTime = 0;
      last = performance.now();
      spin = goalSpin = velocity = 0;
      schedule();
    },
    move(p: number, pass: number, time: number) {
      if (progress !== p || sweep !== pass) {
        if (progress === 0 && p > 0) {
          down = false;
          goalX = goalY = velocity = 0;
        }
        progress = p;
        sweep = pass;
        // Scroll already runs on a frame boundary. A second request here
        // would put the aperture one frame behind the keyboard.
        cancelAnimationFrame(frame);
        render(time);
      }
    },
    dispose() {
      dead = true;
      reel.removeAttribute('data-landed');
      finish();
      events.abort();
      cancelAnimationFrame(frame);
      host.classList.remove('ready');
      delete host.dataset.renderer;
      renderer.dispose();
    },
  };
}
