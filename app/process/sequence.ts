import { clamp, ease } from '../easing';
import { motionPreference } from '../motionPreference';

// All plates occupy one moving aperture. Two low-pass passes keep the
// weights continuous through reversals and clicks that skip a chapter.
export function sequence(section: HTMLElement, show: (index: number) => void) {
  const frame = section.querySelector<HTMLElement>('.build-frame')!;
  const track = section.querySelector<HTMLElement>('.build-track')!;
  const scenes = Array.from(frame.querySelectorAll<HTMLElement>('article'));
  const plates = scenes.map((s) => s.querySelector<HTMLElement>('.build-art')!);
  const reduced = motionPreference();
  const last = scenes.length - 1;
  const target = scenes.map(() => 0),
    lead = target.slice(),
    weight = target.slice();
  let raf = 0,
    time = 0,
    visible = false,
    previous = -1,
    entry = 1,
    first = true;
  function measure() {
    return plates.map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
  }
  let boxes = measure();
  function paint() {
    const [x, y, w, h] = boxes[0].map((_, j) => weight.reduce((sum, t, i) => sum + t * boxes[i][j], 0));
    let total = 0,
      progress = 0;
    weight.forEach((v, i) => {
      const scene = scenes[i],
        plate = plates[i];
      const on = v > 0.0001;
      // Give the words their own clock, even on a fast wheel gesture.
      if (v * entry > 0.76 || v * entry < 0.6) {
        scene.toggleAttribute('data-arrived', v * entry > 0.76);
      }
      scene.style.visibility = on ? 'visible' : 'hidden';
      if (!on) return;
      const [left, top, width, height] = boxes[i];
      total += v;
      progress += v * (i + 1);
      // Alpha over an opaque base avoids the blue flash between images.
      plate.style.opacity = String(v / total);
      plate.style.transform =
        v === 1 ? 'none' : `translate3d(${x - left}px,${y - top}px,0) scale(${w / width},${h / height})`;
      // Move the copy with the nearest edge until its mask closes. In the
      // stacked layout the plates share the same bounds, so there is no drift.
      const reveal = clamp((v - 0.73) / 0.27) * entry;
      scene.style.setProperty('--push-left', Math.min(0, x - left) + 'px');
      scene.style.setProperty('--push-right', Math.max(0, x + w - left - width) + 'px');
      scene.style.setProperty('--reveal', String(reveal));
    });
    track.style.setProperty('--travel', String(progress / scenes.length));
  }
  function tick(now: number) {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(32, Math.max(0, now - time)) / 86);
    time = now;
    let moving = false;
    target.forEach((goal, i) => {
      lead[i] += (goal - lead[i]) * k;
      weight[i] += (lead[i] - weight[i]) * k;
      if (Math.abs(goal - weight[i]) + Math.abs(goal - lead[i]) > 0.00025) moving = true;
    });
    if (moving) raf = requestAnimationFrame(tick);
    else settle();
    paint();
  }
  function settle() {
    target.forEach((goal, i) => {
      weight[i] = lead[i] = goal;
    });
  }
  function aim(position: number, instant = false) {
    target.forEach((_, i) => (target[i] = Math.max(0, 1 - Math.abs(position - i))));
    if (instant || reduced.matches || !visible) {
      cancelAnimationFrame(raf);
      raf = 0;
      settle();
      paint();
    } else if (!raf) {
      time = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function sync() {
    const box = section.getBoundingClientRect();
    const height = frame.offsetHeight;
    const pos = clamp(-box.top / Math.max(1, box.height - height)) * last;
    const index = Math.round(pos);
    show(index);
    const arrival = clamp((1 - box.top / height - 0.16) / 0.72);
    const updated = reduced.matches ? 1 : arrival;
    frame.style.setProperty('--enter', String(updated));
    frame.style.setProperty('--edge-fade', String(clamp((1 - box.bottom / height) * 16)));
    if (entry !== updated) {
      entry = updated;
      paint();
    }
    if (first || pos !== previous || !visible) {
      previous = pos;
      const fraction = pos - Math.floor(pos);
      const blend = Math.floor(pos) + ease((fraction - 0.09) / 0.82);
      // The document spring owns settling, including direction reversals.
      aim(reduced.matches ? index : blend, first);
      first = false;
    }
  }
  function watch() {
    if (visible) sync();
  }
  function refresh() {
    boxes = measure();
    first = true;
    sync();
  }
  const observer = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      sync();
    },
    { rootMargin: '200px' },
  );
  observer.observe(section);
  const resize = new ResizeObserver(refresh);
  resize.observe(frame);
  window.addEventListener('scroll', watch, { passive: true });
  window.addEventListener('pageshow', refresh);
  reduced.addEventListener('change', refresh);
  sync();
  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    resize.disconnect();
    window.removeEventListener('scroll', watch);
    window.removeEventListener('pageshow', refresh);
    reduced.removeEventListener('change', refresh);
  };
}
