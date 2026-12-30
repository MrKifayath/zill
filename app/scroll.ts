import { clamp, ease } from './easing';

type Ride = {
  from: number;
  to: number;
  started: number;
  duration: number;
  camera: boolean;
  flick?: { elapsed: number; tangent: number };
  onFinish?: () => void;
};

// The document is the scroll container, including during project transitions.
export function scrollDriver(
  reel: HTMLElement,
  handheld: MediaQueryList,
  reduced: () => boolean,
  paint: (position: number, time: number) => void,
  signal: AbortSignal,
  snapPosition: (position: number, direction: number, from: number) => number,
  nextStep: (position: number, direction: number) => number | undefined,
  panelStop: (aim: number, from: number, direction: number) => number,
  nearRim: (position: number) => boolean,
  workRange: () => { first: number; last: number; unit: number },
) {
  const main = reel.closest('main')!;
  const services = document.getElementById('services')!;
  const studio = document.getElementById('studio')!;
  const servicesTop = () => scrollY + services.getBoundingClientRect().top;
  let sweeping = false, sweepInput = 0;
  let raf = 0;
  let ride: Ride | undefined;
  let position = scrollY,
    target = position,
    speed = 0;
  let last = 0,
    wheel = false,
    frequency = 11,
    written = scrollY;
  const passive = { passive: true, signal };
  let settleTimer = 0, touching = false, direction = 0;
  let limit: number | undefined, lastInput = 0;
  let touchStart: number | undefined;
  let gestureStart = scrollY, gliding = false;
  let finger: {
    x: number; y: number; time: number; previous: number; velocity: number; dragging: boolean;
    build: boolean;
  } | undefined;

  // Retarget the same spring after the gesture. This preserves velocity
  // on a committed slide and lets the user interrupt the snap at any time.
  function settle() {
    clearTimeout(settleTimer);
    if (touching || ride || reduced() || !direction) return;
    const aim = wheel ? target : scrollY;
    settleTimer = window.setTimeout(() => {
      if (touching || ride || reduced() || document.hidden) return;
      const step = snapPosition(aim, direction, gestureStart);
      const soft = step === aim;
      const landing = soft ? panelStop(aim, gestureStart, direction) : step;
      if (Math.abs(aim - landing) < 0.51) return;
      if (!wheel) {
        position = written = scrollY;
        last = performance.now();
      }
      if ((landing - position) * speed < 0) speed = 0;
      target = landing;
      gliding = soft;
      frequency = soft ? 10 : 14;
      wheel = true;
      schedule();
    }, 115);
  }

  function stop() {
    clearTimeout(settleTimer);
    sweeping = false;
    sweepInput = 0;
    ride = undefined;
    finger = undefined;
    gliding = false;
    limit = touchStart = undefined;
    wheel = false;
    speed = 0;
  }

  function schedule() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
  }

  function suspend() {
    stop();
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function wheelInput(e: WheelEvent) {
    if (
      reduced() ||
      e.defaultPrevented ||
      !e.cancelable ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      !e.deltaY ||
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
      document.querySelector('dialog[open]')
    )
      return;
    if (e.target instanceof Element && e.target.closest('textarea,select,[data-native-scroll]')) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    const delta = e.deltaY * unit;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max <= 0) return;
    if (!wheel && ((scrollY <= 0 && delta < 0) || (scrollY >= max && delta > 0))) return;
    e.preventDefault();
    // Spend the wheel gesture on the wipe. Let a reversal interrupt it
    // immediately and release Services as soon as the gesture ends.
    const now = performance.now();
    if (delta > 0 && (sweeping || (sweepInput && now - sweepInput < 110))) {
      sweepInput = now;
      return;
    }
    // A trackpad can keep sending momentum long after the spring has
    // stopped. Release the boundary on a pause or a direction change.
    const continuing = Math.sign(delta) === direction && now - lastInput < 200;
    if (continuing && limit !== undefined && written === scrollY && Math.abs(target - limit) < 1) {
      lastInput = now;
      return;
    }
    if (!wheel || written !== scrollY || gliding) {
      stop();
      wheel = true;
      target = position = written = scrollY;
      gestureStart = position;
      last = performance.now();
      frequency = Math.abs(delta) < 36 ? 22 : 11;
    }
    // Discard unspent momentum when the user reverses direction. A reversal
    // should move away from the current frame, not a distant queued target.
    if ((target - position) * delta < 0) {
      target = position;
      speed = 0;
    }
    if (!continuing) gestureStart = position;
    const range = workRange();
    if (delta > 0 && gestureStart >= range.last - range.unit * 0.06 &&
        gestureStart <= range.last + range.unit * 0.29 && target + delta - gestureStart >= 24) {
      finishSweep(0);
      sweepInput = now;
      return;
    }
    if (limit === undefined || !continuing) {
      limit = nextStep(position, Math.sign(delta));
    }
    lastInput = now;
    target = Math.max(0, Math.min(max, target + delta));
    if (limit !== undefined) target = delta > 0 ? Math.min(target, limit) : Math.max(target, limit);
    direction = Math.sign(delta);
    settle();
    schedule();
  }

  function tick(time: number) {
    raf = 0;
    const actual = scrollY;
    if ((wheel || ride) && (reduced() || actual !== written)) stop();
    if (!wheel && !ride) {
      paint(actual, time);
      return;
    }

    let done: (() => void) | undefined;
    if (ride) {
      const flick = ride.flick;
      if (flick) {
        // A slow render must not consume the rest of the image exchange.
        flick.elapsed += Math.max(0, Math.min(32, time - last));
        last = time;
      }
      const t = clamp((flick ? flick.elapsed : time - ride.started) / ride.duration);
      const fraction = flick
        ? ease(t) + flick.tangent * t * (1 - t) ** 2
        : ride.camera
          ? ease(t) - 0.064 * Math.sin(4 * Math.PI * t) * Math.sin(Math.PI * t)
          : ease(t);
      position = ride.from + (ride.to - ride.from) * fraction;
      if (t === 1) {
        sweeping = false;
        done = ride.onFinish;
        ride = undefined;
      }
    } else {
      // Exact critically damped response. Keep the fractional position between
      // frames even on browsers that round the document offset to whole pixels.
      const dt = Math.max(0, Math.min(32, time - last)) * 0.001;
      last = time;
      // Keep a fast flick from crossing an entire project in just a few
      // frames. The destination still includes every input delta.
      const lead = (innerHeight * 6.5) / frequency;
      const aim = Math.max(position - lead, Math.min(position + lead, target));
      const gap = position - aim;
      const c = speed + frequency * gap;
      const decay = Math.exp(-frequency * dt);
      position = aim + (gap + c * dt) * decay;
      speed = (speed - frequency * c * dt) * decay;
      if (Math.abs(target - position) < 0.35 && Math.abs(speed) < 5) {
        position = target;
        // The animation has finished, but the input gesture may still be active.
        wheel = gliding = false;
        speed = 0;
      }
    }
    window.scrollTo({ top: position, behavior: 'instant' });
    written = scrollY;
    paint(position, time);
    done?.();
    if (ride || wheel) schedule();
  }

  function move(to: number, duration: number, onFinish?: () => void, camera = false) {
    stop();
    if (reduced()) {
      window.scrollTo({ top: to, behavior: 'instant' });
      paint(scrollY, performance.now());
      onFinish?.();
      return;
    }
    written = scrollY;
    ride = { from: written, to, started: performance.now(), duration, camera, onFinish };
    schedule();
  }

  function finishSweep(velocity: number) {
    const to = servicesTop();
    const duration = 280 + 420 * clamp((to - scrollY) / (1.4 * workRange().unit));
    finishGesture(to, velocity, duration);
    sweeping = true;
  }

  function finishGesture(to: number, velocity: number, duration?: number) {
    const distance = to - scrollY;
    duration ??= 160 + 245 * Math.sqrt(Math.min(1, Math.abs(distance) / workRange().unit));
    move(to, duration);
    if (ride) {
      last = ride.started;
      // Continue the drag at release speed, easing to zero at the next stop.
      const tangent = distance ? Math.max(0, Math.min(2, velocity * duration / distance)) : 0;
      ride.flick = { elapsed: 0, tangent };
    }
  }

  function nativeScroll() {
    if (scrollY === written) return;
    if (wheel || ride) stop();
    const now = performance.now();
    if (now - lastInput > 150 || direction !== Math.sign(scrollY - written)) gestureStart = written;
    lastInput = now;
    direction = Math.sign(scrollY - written);
    written = scrollY;
    settle();
    schedule();
  }
  window.addEventListener('scroll', nativeScroll, passive);
  main.addEventListener('wheel', wheelInput, { passive: false, signal });
  document
    .querySelector<HTMLElement>('body>header')
    ?.addEventListener('wheel', wheelInput, { passive: false, signal });
  // Own the camera move and vertical swipes between projects and process steps.
  // Leave the exits, horizontal controls and pinch zoom to the browser.
  function drag(event: TouchEvent) {
    if (!finger || touchStart === undefined || !event.cancelable || event.touches.length !== 1) return;
    const { first, last, unit } = workRange();
    const point = event.touches[0];
    const dy = finger.y - point.clientY;
    const edge = finger.build ? nextStep(touchStart, Math.sign(dy)) : undefined;
    if (!finger.dragging) {
      if (Math.abs(dy) < 5 || Math.abs(dy) <= Math.abs(finger.x - point.clientX)) return;
      if (finger.build ? edge === undefined : dy < 0 && touchStart <= first + 1) {
        finger = undefined;
        return;
      }
      finger.dragging = true;
    }
    event.preventDefault();
    const camera = touchStart < first - 1;
    const leaving = touchStart >= last - unit * 0.06 && dy > 0;
    const y = finger.build ? touchStart + Math.sign(dy) * Math.min(Math.abs(dy), Math.abs((edge ?? touchStart) - touchStart))
      : leaving ? touchStart + Math.min(unit, dy)
      : camera ? Math.max(0, Math.min(first, touchStart + dy))
      : Math.max(first, Math.min(last, touchStart + Math.max(-unit, Math.min(unit, dy))));
    const dt = Math.max(1, event.timeStamp - finger.time);
    const speed = (y - finger.previous) / dt;
    finger.velocity += (speed - finger.velocity) * Math.min(1, dt / 40);
    finger.previous = y;
    finger.time = event.timeStamp;
    window.scrollTo({ top: y, behavior: 'instant' });
    written = scrollY;
    schedule();
  }
  function syncTouch() {
    if (handheld.matches) main.addEventListener('touchmove', drag, { passive: false, signal });
    else main.removeEventListener('touchmove', drag);
  }
  syncTouch();
  handheld.addEventListener('change', syncTouch, { signal });

  function release(event: TouchEvent) {
    if (!finger?.dragging || touchStart === undefined) return false;
    const { first, last, unit } = workRange();
    const velocity = event.type === 'touchend' && event.timeStamp - finger.time < 90
      ? finger.velocity : 0;
    if (finger.build) {
      const sign = Math.sign(scrollY - touchStart);
      if (!sign) return true;
      // Spend the inertial tail on the same step as the finger drag.
      const edge = nextStep(touchStart, sign) ?? touchStart;
      const coast = scrollY + velocity * 165;
      const aim = sign > 0 ? Math.min(edge, Math.max(scrollY, coast)) : Math.max(edge, Math.min(scrollY, coast));
      const step = snapPosition(aim, sign, touchStart);
      finishGesture(step === aim ? panelStop(aim, touchStart, sign) : step, velocity);
    } else if (touchStart < first - 1) {
      // A short coast can carry a flick to the rim. Continue the camera
      // through that point without letting native inertia skip Forma.
      const coast = Math.max(0, Math.min(first, scrollY + velocity * 165));
      const arrive = scrollY > touchStart && velocity >= 0 && nearRim(coast);
      if (arrive || Math.abs(coast - scrollY) > 1) finishGesture(arrive ? first : coast, velocity);
    } else {
      const delta = scrollY - touchStart;
      const commit = event.type === 'touchend' &&
        (Math.abs(delta) >= Math.min(64, unit * 0.09) ||
         (Math.abs(delta) >= 22 && Math.abs(velocity) >= 0.32));
      if (commit && delta > 0 && touchStart >= last - unit * 0.06) {
        finishSweep(velocity);
        return true;
      }
      const start = (touchStart - first) / unit;
      const index = !commit ? Math.round((scrollY - first) / unit)
        : delta > 0 ? Math.floor(start + 0.12) + 1 : Math.ceil(start - 0.12) - 1;
      finishGesture(Math.max(first, Math.min(last, first + index * unit)), velocity);
    }
    return true;
  }

  function touch(event: TouchEvent) {
    touching = event.touches.length > 0;
    if (touching) {
      stop();
      touchStart = scrollY;
      if (handheld.matches && !reduced() && event.touches.length === 1 &&
          !document.querySelector('dialog[open]') && (window.visualViewport?.scale ?? 1) === 1) {
        const build = scrollY >= servicesTop() - 1 && studio.getBoundingClientRect().top >= -1;
        if (!build && scrollY > workRange().last + 1) return;
        const point = event.touches[0];
        finger = { build, x: point.clientX, y: point.clientY, time: event.timeStamp,
          previous: scrollY, velocity: 0, dragging: false };
      }
    } else {
      if (!release(event)) settle();
      finger = undefined;
      touchStart = undefined;
    }
  }
  window.addEventListener('touchstart', touch, passive);
  window.addEventListener('touchend', touch, passive);
  window.addEventListener('touchcancel', touch, passive);
  for (const event of ['pointerdown', 'keydown', 'hashchange']) {
    window.addEventListener(event, stop, { capture: true, ...passive });
  }
  window.addEventListener('pagehide', suspend, passive);
  document.addEventListener('visibilitychange', suspend, passive);
  signal.addEventListener('abort', suspend, { once: true });
  return { move, stop, navigating: () => !!ride?.onFinish };
}
