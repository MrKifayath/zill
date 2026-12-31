import { blueHour, Follower } from './intro';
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

type Crossing = { from: number; to: number; threshold: number };

export function workSnap(mode: Playback, signal: AbortSignal, request: () => void) {
  const phone = matchMedia(
    '(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-height: 540px)',
  );
  let previousY = scrollY;
  let jumping = false;
  let drag:
    | { x: number; y: number; origin: number; top: number; time: number; speed: number; edge?: Crossing }
    | undefined;
  let lastWheel = -Infinity;
  let lastMagnitude = 0;
  let tailMinimum = Infinity;
  let lastFrame = 0;
  let target: number | undefined;
  let settling = false;
  let start = 0;
  let edges: Crossing[] = [];
  let lastAspect = 0;
  let workFraction = 0;
  let wheelEdge: Crossing | undefined;
  const position = new Follower(previousY, 25);

  function adjacent(y: number, direction: number) {
    return edges.find((edge) => (edge.to - y) * direction > 1 && (edge.to - edge.from) * direction > 0);
  }
  function interrupt() {
    target = undefined;
    settling = false;
  }
  function manual() {
    jumping = false;
    wheelEdge = drag = undefined;
    interrupt();
  }
  function settle(to: number, now: number) {
    if (target === undefined) {
      position.reset(scrollY);
      lastFrame = now;
    }
    // A single response carries the wheel's velocity into the automatic settle.
    start = target === undefined ? now : now - 145;
    settling = true;
    target = to;
    request();
  }

  document.addEventListener(
    'click',
    (e) => {
      if (!e.defaultPrevented && (e.target as Element).closest('a[href^="#"]')) {
        manual();
        jumping = true;
      }
    },
    { signal },
  );
  window.addEventListener(
    'scrollend',
    () => {
      jumping = false;
    },
    { signal },
  );
  window.addEventListener('pointerdown', manual, { signal });
  window.addEventListener('keydown', manual, { signal });
  window.addEventListener('resize', manual, { signal });
  mode.addEventListener('change', manual, { signal });

  // Keep vertical drags attached to the finger. Browser flings can travel
  // several screens, so project release velocity only within the next edge.
  window.addEventListener(
    'touchstart',
    (e) => {
      manual();
      if (
        mode.matches ||
        e.touches.length !== 1 ||
        (visualViewport?.scale ?? 1) > 1 ||
        (e.target instanceof Element && e.target.closest('.zTray,dialog,input,textarea,select')) ||
        document.querySelector('dialog[open]')
      )
        return;
      const { clientX: x, clientY: y } = e.touches[0];
      drag = { x, y, origin: scrollY, top: scrollY, time: e.timeStamp, speed: 0 };
    },
    { passive: true, signal },
  );
  window.addEventListener(
    'touchmove',
    (e) => {
      if (!drag) return;
      if (!e.cancelable || e.touches.length !== 1) {
        drag = undefined;
        return;
      }
      const { clientX: x, clientY: y } = e.touches[0];
      const delta = drag.y - y;
      if (!drag.edge && Math.abs(x - drag.x) >= Math.abs(delta)) {
        drag = undefined;
        return;
      }
      const direction = Math.sign(delta);
      const edge = adjacent(drag.origin, direction);
      if (!edge && !drag.edge) {
        drag = undefined;
        return;
      }
      e.preventDefault();
      drag.edge = edge;
      const top = edge
        ? drag.origin + direction * Math.min(Math.abs(delta), Math.abs(edge.to - drag.origin))
        : drag.origin;
      const elapsed = Math.max(8, e.timeStamp - drag.time);
      drag.speed = 0.3 * drag.speed + (0.7 * (top - drag.top)) / elapsed;
      drag.time = e.timeStamp;
      drag.top = top;
      request();
    },
    { passive: false, signal },
  );
  window.addEventListener(
    'touchend',
    (e) => {
      const finger = drag;
      drag = undefined;
      if (!finger?.edge) return;
      const { edge, top } = finger;
      const dir = Math.sign(edge.to - edge.from);
      const velocity = e.timeStamp - finger.time < 85 ? finger.speed : 0;
      const coast = Math.max(-innerHeight * 0.26, Math.min(innerHeight * 0.26, velocity * 105));
      const projected = top + coast;
      window.scrollTo({ top, behavior: 'instant' });
      previousY = scrollY;
      // Only count travel past the last readable row of a tall section.
      // Both directions of the opening transition retain the optical threshold.
      const travel = (top - edge.from) * dir;
      const shortSwipe =
        phone.matches && edge.from > 0 && edge.to > 0 && travel >= (velocity * dir > 0.35 ? 24 : 48);
      if ((shortSwipe || (projected - edge.threshold) * dir >= 0) && (edge.to - top) * dir > 0.5) {
        settle(edge.to, performance.now());
      } else if (coast * dir > 0 && (edge.to - projected) * dir > 0) {
        position.reset(scrollY);
        lastFrame = performance.now();
        target = projected;
      }
      request();
    },
    { passive: true, signal },
  );
  window.addEventListener('touchcancel', manual, { signal });

  window.addEventListener(
    'wheel',
    (e) => {
      if (
        mode.matches ||
        e.ctrlKey ||
        e.shiftKey ||
        !e.cancelable ||
        Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
        (e.target instanceof Element && e.target.closest('.zTray,dialog')) ||
        document.querySelector('dialog[open]') ||
        !edges.length
      )
        return;

      const now = performance.now();
      const dir = Math.sign(e.deltaY);
      // Trackpads can deliver an uninterrupted stream of tiny momentum events.
      // A renewed push after that tail starts the next section without mouse movement.
      const magnitude = Math.abs(e.deltaY);
      const gap = now - lastWheel;
      // Compare against the quietest part of the tail, so a slow acceleration
      // (1, 2, 3, 4, 5...) also releases the previous section.
      const renewed =
        e.deltaMode === 0 && tailMinimum <= 12 && magnitude >= Math.max(5, tailMinimum * 1.8);
      const fresh = gap > 175 || (gap > 80 && magnitude >= 4 && magnitude >= lastMagnitude) || renewed;
      tailMinimum = fresh || magnitude < lastMagnitude ? magnitude : Math.min(tailMinimum, magnitude);
      lastWheel = now;
      lastMagnitude = magnitude;
      jumping = false;
      e.preventDefault();
      if (target !== undefined && (target - scrollY) * dir < 0) interrupt();
      let origin = scrollY;
      if (settling && target !== undefined) {
        // Never restart the settle on the final fractional pixels.
        if (!fresh || Math.abs(target - scrollY) > 12) return;
        origin = target;
        interrupt();
      }
      if (!wheelEdge || fresh || (wheelEdge.to - wheelEdge.from) * dir < 0)
        wheelEdge = adjacent(origin, dir);
      if (!wheelEdge) {
        // Tall contact pages still have content below the final anchor.
        if (dir > 0) window.scrollBy({ top: e.deltaY, behavior: 'instant' });
        return;
      }
      if ((wheelEdge.to - scrollY) * dir <= 1) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      const intent = (target ?? origin) + e.deltaY * unit;
      if ((intent - wheelEdge.threshold) * dir >= 0) {
        settle(wheelEdge.to, now);
      } else {
        if (target === undefined) {
          position.reset(scrollY);
          lastFrame = now;
        }
        target = intent;
        request();
      }
    },
    { passive: false, signal },
  );

  return (
    now: number,
    aspect: number,
    work: number,
    services: number,
    studio: number,
    contact: number,
  ) => {
    const y = scrollY;
    const last = previousY;
    previousY = y;
    if (mode.matches || jumping || document.querySelector('dialog[open]')) {
      interrupt();
      return;
    }

    // On tall sections, leave every row reachable before the next reveal.
    const h = innerHeight;
    if (lastAspect !== aspect) {
      lastAspect = aspect;
      // Invert the visible Blue Hour horizon once per viewport shape.
      let low = 0,
        high = 1;
      for (let i = 0; i < 14; i++) {
        const mid = (low + high) / 2;
        if (covered(blueHour(mid), aspect)) high = mid;
        else low = mid;
      }
      workFraction = high;
    }
    const servicesEnd = Math.max(services, studio - h);
    const studioEnd = Math.max(studio, contact - h);
    const edge = (from: number, to: number, fraction: number) => ({
      from,
      to,
      threshold: from + (to - from) * fraction,
    });
    edges = [
      edge(0, work, workFraction),
      edge(work, services, 0.5),
      edge(servicesEnd, studio, 0.4),
      edge(studioEnd, contact, 0.3),
      edge(contact, studioEnd, 0.3),
      edge(studio, servicesEnd, 0.4),
      edge(services, work, 0.5),
      edge(work, 0, 0.4),
    ];

    const dir = Math.sign(y - last);
    if (drag?.edge) {
      window.scrollTo({ top: drag.top, behavior: 'instant' });
      previousY = scrollY;
      return;
    }
    if (dir && target !== undefined) {
      if (settling && (target - y) * dir > 0) position.reset(y);
      else interrupt();
    }
    // Native keyboard and touch input share the same boundaries. Ignore
    // direct anchor jumps and browser-restored scroll positions.
    if (!settling && dir) {
      const edge = adjacent(last, dir);
      if (
        edge &&
        (edge.to - y) * dir > 1 &&
        (y - edge.threshold) * dir >= 0 &&
        (last - edge.threshold) * dir < 0
      )
        settle(edge.to, now);
    }

    if (target === undefined) return;
    const dt = clamp((now - lastFrame) / 40) * 0.04;
    lastFrame = now;
    // Soften the initial acceleration from rest, then decay to zero speed
    // without a bounce. Small manual steps stay closely coupled to the wheel.
    const rate = settling ? 12.5 * (0.34 + 0.66 * ease((now - start) / 145)) : 25;
    const next = position.advance(target, dt, rate);
    const reached = Math.abs(next - target) < 0.5 || (next - target) * (y - target) <= 0;
    window.scrollTo({ top: reached ? target : next, behavior: 'instant' });
    previousY = scrollY;
    if (reached) interrupt();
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

export function studioMotion(
  mode: Playback,
  services: HTMLElement,
  el: HTMLElement,
  contact: HTMLElement,
) {
  const page = el.querySelector<HTMLElement>('.zStudioPage')!;
  const invitation = contact.querySelector<HTMLElement>('.zContactPage')!;
  const topLinks = invitation.querySelector<HTMLElement>('.zTop')!;
  const inviteButton = invitation.querySelector<HTMLElement>('.zButton')!;

  // Section boxes are anchors. Only their inner surfaces move, so their
  // measured positions never include a transform from the previous frame.
  let previousEntry = -1;
  const mobile = matchMedia('(max-width: 760px), (max-aspect-ratio: 9/10)');
  return function layout(top: number, next: number, height: number) {
    const h = innerHeight;
    const enter = mode.matches ? 1 : clamp(1 - top / h);
    const leave = mode.matches ? 0 : clamp(1 - next / h);
    if (previousEntry !== enter) {
      previousEntry = enter;
      const stage = (name: string, a: number, b: number) =>
        el.style.setProperty('--' + name, ease((enter - a) / (b - a)).toFixed(4));
      // Reveal from the bottom upwards, following the trailing edge of Services.
      stage('last', 0.04, 0.55);
      stage('process', 0, 0.36);
      stage('split', 0.19, 0.64);
      stage('copy', 0.2, 0.61);
      stage('title', 0.6, 0.92);
      services.style.setProperty('--peel', String(Math.sin(Math.PI * enter)));
      page.style.setProperty('--shade', String(0.16 * (1 - ease(enter))));
    }

    // Hold the lower page behind Services. After its final row is visible,
    // Studio recedes as one sheet, then clears the centred invitation.
    const tuck = clamp(top / h) * h * 0.86;
    const round = ease(leave / 0.43);
    const retreat = ease((leave - 0.26) / 0.72);
    const shrink = mobile.matches
      ? 1 - 0.205 * round - 0.14 * retreat
      : 1 - 0.105 * round - 0.075 * retreat;
    const lift = h * (leave - ease((leave - 0.29) / 0.7));
    page.style.transform = mode.matches
      ? 'none'
      : 'translateY(' + (lift - tuck) + 'px) scale(' + shrink + ')';
    const crop = leave > 0 ? Math.max(0, height - h) : 0;
    page.style.clipPath = leave > 0 ? 'inset(' + crop + 'px 0 0 round ' + round * 44 + 'px)' : 'none';
    const uncovered = mode.matches ? 1 : leave;
    invitation.style.setProperty('--uncover', String(uncovered));
    topLinks.style.pointerEvents = uncovered < 0.8 ? 'none' : '';
    inviteButton.style.pointerEvents = uncovered < 0.55 ? 'none' : '';
    invitation.style.transform = mode.matches
      ? 'none'
      : 'translateY(' + -Math.min(h, Math.max(0, next)) + 'px)';
  };
}
