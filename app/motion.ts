import { createRing, portalCamera, type Ring } from './ring';
import { clamp, ease } from './easing';
import { scrollDriver } from './scroll';
import { motionPreference } from './motionPreference';
import { workPane } from './workPane';

import projects from '../projects.json';

function cameraProgress(path: number) {
  const travel = clamp((path - 0.012) / 1.13);
  return (travel + ease(travel)) * 0.5;
}

export const anchors = projects.map(({ slug }, index) => index === 0 ? 'work' : slug);
const lastIndex = anchors.length - 1;
const lastStop = 1.25 + lastIndex;
export const reelLength = lastStop + 1.4;
const key = 'studio-return';
function save(name: string, value: string) {
  try {
    sessionStorage.setItem(name, value);
  } catch {
    /* Storage is optional. */
  }
}
function take(name: string) {
  try {
    return sessionStorage.getItem(name);
  } catch {
    return null;
  }
}
function scrollUnit(root: HTMLElement) {
  return Math.round(root.offsetHeight / reelLength);
}
export function remember(index: number, target: string) {
  const reel = document.querySelector<HTMLElement>('.reel')!;
  save(key, JSON.stringify({ index, target, position: scrollY / scrollUnit(reel) }));
}

// At the exchange both surfaces move together, separated by a narrow band of paper.
function exchange(element: HTMLElement, offset: number) {
  const distance = Math.abs(offset);
  const t = ease((distance - 0.085) / 0.83);
  element.style.display = t === 1 ? 'none' : 'block';
  if (t === 1) return;
  const outgoing = offset < 0;
  const w = outgoing ? 1 - 0.71 * t : 1 - 0.42 * t - 0.36 * t ** 5;
  const h = 1 - 0.92 * t;
  const other = 1 - t;
  const y = outgoing
    ? -0.19 * t * t - 0.08 * t
    : t - 0.19 * other * other + 0.21 * t * other + 0.19 * other ** 8;
  element.style.cssText =
    'visibility:visible;width:' + w * 100 + '%;height:' + h * 100 + '%;top:' + y * 100 + '%;bottom:auto';
}

export function attachStage(root: HTMLElement, select: (index: number) => void) {
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const stage = get('.stage'),
    hero = get('.hero'),
    gallery = get('.gallery'),
    media = get('.media');
  const sky = get('.sky'),
    intro = get('.intro'),
    info = get('.info');
  const previews = Array.from(root.querySelectorAll<HTMLElement>('.preview'));
  const handheld = matchMedia('(pointer: coarse) and (hover: none)');
  let prepared = -1;
  const hints = root.querySelectorAll<HTMLElement>('.hint');
  const sculpture = get('.sculpture');
  const art = get('.artbox');
  const studio = document.getElementById('studio')!;
  const reduce = motionPreference();
  let ring: Ring | undefined;
  let unit = 0,
    height = 0,
    sweepStart = lastStop + .29,
    active = -1,
    path = 0;
  let width = 0,
    panelWidth = 0,
    panelHeight = 0;
  let previousProgress = -1;
  let artWidth = 0,
    artX = 0,
    artY = 0;
  const events = new AbortController();
  const options = { signal: events.signal };
  const glass = get('.work-glass');
  const updatePane = workPane(glass, events.signal);

  const panels = Array.from(document.querySelectorAll<HTMLElement>('main>.panel'));
  const copy = panels.map((panel) =>
    Array.from(panel.querySelectorAll<HTMLElement>(':scope > :is(div:first-child,.studio-copy,.rows,.bottom)')),
  );
  let headerHeight = 0;
  const studioCopy = studio.querySelector<HTMLElement>('.studio-copy')!;
  const studioObserver = new IntersectionObserver(([entry]) => {
    studio.toggleAttribute('data-reading', entry.isIntersecting);
  });
  studioObserver.observe(studioCopy);
  const reduced = () => reduce.matches;
  const services = document.getElementById('services')!;
  const process = document.getElementById('process')!;
  const frame = process.querySelector<HTMLElement>('.build-frame')!;
  const steps = process.querySelectorAll('.build-scene').length - 1;
  function processStops() {
    const start = scrollY + process.getBoundingClientRect().top;
    const step = (process.offsetHeight - frame.offsetHeight) / steps;
    return { start, step, end: start + step * steps };
  }
  function nextStep(position: number, direction: number) {
    const { start, step, end } = processStops();
    // A fast wheel flick from the gallery or the process should still
    // leave a full frame for Services before continuing in either direction.
    const servicesTop = scrollY + services.getBoundingClientRect().top;
    if (direction > 0 && position < servicesTop - 2) return servicesTop;
    if (direction < 0 && position > servicesTop + 2 && position <= start + 1) return servicesTop;
    if (direction > 0 && position < start - 1) return start;
    if (direction < 0 && position > end + 1) return end;
    if (step <= 0 || (direction > 0 ? position >= end - 1 : position <= start + 1)) return;
    const here = (position - start) / step;
    const next = direction > 0 ? Math.floor(here + .13) + 1 : Math.ceil(here - .13) - 1;
    return start + Math.max(0, Math.min(steps, next)) * step;
  }
  function snapPosition(position: number, direction: number, from: number) {
    const { start, step, end } = processStops();
    if (position > start && position < end) {
      const phase = (position - start) / step;
      // A long return swipe should finish moving up, even if momentum
      // stopped just past a chapter. Keep the tolerance for small nudges.
      const returning = handheld.matches && direction < 0 && from - position > step;
      const threshold = returning ? 1 / step : Math.min(.25, 100 / step);
      return start + Math.floor(phase + (direction > 0 ? 1 - threshold : threshold)) * step;
    }
    const slide = position / unit - 1.25;
    if (!(slide > 0 && slide < anchors.length - 1)) return position;
    const threshold = Math.min(0.24, 210 / unit);
    const landing = Math.floor(slide + (direction > 0 ? 1 - threshold : threshold));
    return (1.25 + landing) * unit;
  }
  const restingPanels = [services, studio, document.getElementById('contact')!];
  function panelStop(aim: number, from: number, direction: number) {
    const { start, end } = processStops();
    // Settle the gap between full screens, but leave room to read an
    // expanded accordion when Services grows taller than the viewport.
    const top = scrollY + services.getBoundingClientRect().top;
    if (aim > top && aim < start && start - top <= innerHeight + 4) {
      const threshold = Math.min(96, innerHeight * .18);
      const advance = direction > 0 ? aim - top >= threshold : start - aim < threshold;
      return advance ? start : top;
    }
    // Approach the pinned frame from either end. Elsewhere, only attract
    // nearby panels in the direction of travel.
    const edge = direction > 0 ? start : end;
    const distance = (edge - aim) * direction;
    const proximity = Math.min(420, innerHeight * .42);
    if (distance >= 0 && distance <= proximity && (edge - from) * direction > 2) return edge;
    for (const panel of restingPanels) {
      const bounds = panel.getBoundingClientRect();
      const top = scrollY + bounds.top;
      const reach = panel === services ? proximity : Math.min(320, innerHeight * .34);
      const gap = (top - aim) * direction;
      if (gap > reach || gap < -reach * .45 || (top - from) * direction <= 2) continue;
      if (bounds.height > innerHeight + 4 && aim > top && direction > 0) continue;
      if (gap < 0 && Math.abs(from - top) < reach * .55) continue;
      return top;
    }
    return aim;
  }
  function nearRim(position: number) {
    const p = cameraProgress(position / unit);
    if (!ring) return p >= 0.9;
    // Wait for the glass to defocus and the opening to nearly span the
    // longer side of the screen, even in landscape or with toolbars hidden.
    // The visible inner edge is smaller than the photo's overscan mask.
    const radius = 0.125 * artWidth * portalCamera(p).magnification;
    return p >= 0.59 && (p >= 0.7 || radius >= 0.41 * Math.max(width, height));
  }
  const driver = scrollDriver(root, handheld, reduced, paint, events.signal,
    snapPosition, nextStep, panelStop, nearRim,
    () => ({ first: 1.25 * unit, last: lastStop * unit, unit }));
  const replay = get('.replay');
  function loadRing(assemble = false) {
    if (ring || replay.hidden) return;
    try {
      ring = createRing(sculpture, assemble, reduced());
      if (assemble) document.body.dataset.opening = 'building';
    } catch {
      replay.hidden = true;
      sculpture.dataset.renderer = 'poster';
    }
  }
  replay.addEventListener(
    'click',
    () => {
      driver.stop();
      history.replaceState(history.state, '', '#home');
      scrollTo(0, 0);
      loadRing();
      ring?.replay();
      paint();
    },
    options,
  );
  function skip() {
    if (!document.body.dataset.opening) return;
    ring?.skip();
    get('.intro .pill').focus({ preventScroll: true });
  }
  get('.skip').addEventListener('click', skip, options);
  function paint(position = scrollY, time = performance.now()) {
    path = position / unit;
    const progress = path - 1.25;
    const slide = Math.max(0, Math.min(lastIndex, progress));
    const index = Math.round(slide);
    const showWork = path >= 0.89;
    const visible = path < reelLength;
    // Spread the high-magnification part of the dolly over more wheel travel.
    const p = reduced() ? Number(showWork) : cameraProgress(path);
    const sweep = reduced() ? 0 : clamp((path - sweepStart) / (reelLength - sweepStart));
    if (!ring && (p < 1 || (sweep > 0 && sweep < 1))) loadRing();
    const cover = ring && !reduced() ? ease((p - 0.21) / 0.145) : ease((p - 0.51) / 0.44);
    const settle = ring && !reduced() ? ease((p - 0.69) / 0.31) : 1;
    const studioBounds = revealPanels();
    document.body.dataset.tone =
      studioBounds.top <= height * 0.06 && studioBounds.bottom > height * 0.06
        ? 'dark'
        : path < lastStop + .46 && cover > 0.3
          ? settle < 0.7
            ? p < 0.685
              ? ''
              : 'dark'
            : 'split'
          : '';
    root.toggleAttribute('data-away', path > 0.03);
    ring?.move(p, sweep, time);
    const selected = reduced() ? index : slide;
    // Hidden lazy images otherwise begin decoding during the first swipe.
    if (handheld.matches && p > 0.45 && visible && index !== prepared) {
      prepared = index;
      const next = previews[index + 1]?.querySelector('img');
      if (next) {
        next.loading = 'eager';
        void next.decode().catch(() => {});
      }
    }
    const paneReveal = ease((settle - 0.55) / 0.45) * (1 - ease(sweep / 0.4));
    glass.style.opacity = String(paneReveal);
    updatePane(selected, width > 720 && height > 540 && visible && showWork && paneReveal > 0, reduced());
    if (!visible && active >= 0) return;
    if (index !== active) {
      active = index;
      select(active);
      previews.forEach((el, i) => {
        el.inert = i !== active;
      });
    }
    if (!driver.navigating() && path > 1.04 && path < lastStop + .39 && location.hash !== '#' + anchors[active]) {
      history.replaceState(history.state, '', '#' + anchors[active]);
    } else if (!driver.navigating() && path < 0.02 && anchors.includes(location.hash.slice(1))) {
      history.replaceState(history.state, '', '#home');
    }
    gallery.style.visibility = cover > 0 ? 'visible' : 'hidden';
    gallery.inert = !showWork;
    hero.style.visibility = p === 1 ? 'hidden' : 'visible';
    hero.inert = showWork || p >= 0.19;
    const clear = 1 - ease(p / 0.13);
    intro.style.setProperty('--depart', String(1 - clear));
    intro.style.opacity = String(clear);
    hints.forEach((el) => (el.style.opacity = String(clear)));
    sky.style.opacity = String(1 - cover);
    // Reveal the keyboard's light backdrop first. Introduce the dark header
    // gradient only as the photograph takes over the entire screen.
    const enter = ease((p - 0.65) / 0.093);
    media.style.setProperty('--shade', String(enter));
    if (!ring) sculpture.style.opacity = String(1 - cover);
    else sculpture.style.opacity = '1';
    info.style.setProperty('--arrive', String(ease((settle - 0.48) / 0.52)));
    media.style.width = settle === 1 ? '' : width - (width - panelWidth) * settle + 'px';
    media.style.height = settle === 1 ? '' : height - (height - panelHeight) * settle + 'px';
    media.style.borderRadius = settle === 1 ? '' : 28 * settle + 'px';
    if (selected !== previousProgress) {
      previousProgress = selected;
      previews.forEach((el, i) => exchange(el, i - selected));
    }
    // Keep the key inside the aperture until the torus fills the viewport.
    if (ring && p < 0.69 && p > 0) {
      const { offset: off, magnification } = portalCamera(p);
      const x = width / 2 + artX * off,
        y = height / 2 + artY * off;
      const radius = 0.202 * artWidth * magnification;
      media.style.clipPath = 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)';
      const approach = ease((p - 0.47) / 0.22);
      // Start with a wider crop through the aperture. Keep the picture beyond
      // the blurred lip, including on a narrow portrait screen.
      const size = Math.max(0.56 * Math.min(width, height), 1.47 * radius);
      const w = Math.min(width, Math.max(size, width * approach)),
        h = Math.min(height, Math.max(size, height * approach));
      previews[0].style.width = w + 'px';
      previews[0].style.height = h + 'px';
      const dx = (x - width / 2) * (1 - approach);
      const dy = (y - height / 2) * (1 - approach) + (height - h) * 0.045;
      previews[0].style.transform = 'translate(' + dx + 'px,' + ((height - h) / 2 + dy) + 'px)';
    } else if (media.style.clipPath) {
      media.style.clipPath = '';
      exchange(previews[0], -selected);
    }
  }

  // Map each panel's entrance and exit to the actual viewport. Hash links
  // land at a completed frame, including when the user jumps past the reel.
  function revealPanels() {
    const bounds = panels.map((panel) => panel.getBoundingClientRect());
    // Fade only the text crossing the fixed header. Keep the photographic
    // backgrounds continuous and avoid putting a panel behind the navigation.
    const masks = copy.map((blocks, i) =>
      bounds[i].top < 0 && bounds[i].bottom > 0
        ? blocks.map((block) => headerHeight - block.getBoundingClientRect().top)
        : null,
    );
    for (const [i, panel] of panels.entries()) {
      const rect = bounds[i];
      for (const [j, block] of copy[i].entries()) {
        const edge = masks[i]?.[j] ?? -40;
        if (edge > -40) {
          block.style.maskImage = `linear-gradient(transparent ${edge}px, black ${edge + 40}px)`;
        } else if (block.style.maskImage) {
          block.style.removeProperty('mask-image');
        }
      }
      const entering = reduced() ? 1 : clamp((height - rect.top) / height);
      const leaving = reduced() ? 0 : clamp(-rect.bottom / height + 1);
      const entry = entering >= 1 ? 1 : ease((entering - 0.07) / 0.84);
      const exit = ease(leaving);
      const state = entry.toFixed(4) + '/' + exit.toFixed(4);
      if (panel.dataset.flow === state) continue;
      panel.dataset.flow = state;
      panel.style.setProperty('--arrive', entry.toString());
      panel.style.setProperty('--leave', exit.toString());
    }
    return bounds[panels.indexOf(studio)];
  }
  function measure() {
    const nextUnit = scrollUnit(root);
    // A toolbar resize changes the view, not the section we are travelling to.
    if (unit !== nextUnit || width !== stage.offsetWidth) driver.stop();
    unit = nextUnit;
    height = stage.offsetHeight;
    width = stage.offsetWidth;
    // The last photo releases earlier in a taller window. Start covering it
    // just before that point, while keeping the last project fully reachable.
    sweepStart = Math.max(lastStop + .01, lastStop + .29 - (sculpture.clientHeight - unit) / unit);
    headerHeight = document.querySelector('body > header')!.getBoundingClientRect().bottom;
    media.style.width = media.style.height = '';
    panelWidth = media.getBoundingClientRect().width;
    panelHeight = media.getBoundingClientRect().height;
    const bounds = art.getBoundingClientRect();
    artWidth = bounds.width;
    artX = bounds.x + 0.402 * artWidth - width / 2;
    artY = bounds.y + 0.4615 * bounds.height - height / 2;
    ring?.resize();
    paint();
  }
  function go(delta: number) {
    const next = (active + delta + anchors.length) % anchors.length;
    driver.move(unit * (1.25 + next), Math.abs(next - active) > 1 ? 1180 : 780);
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && document.body.dataset.opening) skip();
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      path < 1 ||
      path > lastStop + .35 ||
      document.querySelector('dialog[open]')
    )
      return;
    if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key)) {
      const delta = ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1;
      if (active + delta >= 0 && active + delta < anchors.length) {
        e.preventDefault();
        go(delta);
      }
    }
  }
  // Some mobile engines update visualViewport before dvh. Ignore pinch zoom.
  const viewport = window.visualViewport;
  function syncViewport() {
    if (viewport && viewport.scale === 1) {
      root.style.setProperty('--visible-height', Math.ceil(viewport.height) + 'px');
    }
  }
  syncViewport();
  viewport?.addEventListener('resize', syncViewport, options);
  const frames = new ResizeObserver(() => {
    if (stage.offsetHeight !== height || stage.offsetWidth !== width || scrollUnit(root) !== unit) measure();
  });
  frames.observe(stage);
  frames.observe(root);
  window.addEventListener('resize', measure, options);
  window.addEventListener('hashchange', measure, options);
  window.addEventListener('pageshow', measure, options);
  window.addEventListener('keydown', onKey, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden) measure();
    },
    options,
  );
  window.addEventListener('focus', measure, options);
  get('.prev').addEventListener('click', () => go(-1), options);
  get('.next').addEventListener('click', () => go(1), options);

  // Keep native link semantics for other pages, new tabs and downloads.
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    const camera = hero.contains(link) && link.hash === '#work';
    const to = Math.min(document.documentElement.scrollHeight - innerHeight,
      scrollY + target.getBoundingClientRect().top);
    const duration = camera ? 1120 : Math.min(720, 380 + 115 * Math.sqrt(Math.abs(to - scrollY) / height));
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    driver.move(to, duration, () => {
      const focus = target.id === 'work' ? get('.project-link') : target;
      if (!focus.hasAttribute('tabindex') && focus.tabIndex < 0) focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }, camera);
  }, options);

  const id = location.hash.slice(1);
  const target = document.getElementById(id);
  if (target && !scrollY) target.scrollIntoView();
  if (!scrollY && (!id || id === 'home')) {
    const firstVisit = !take('studio-intro') && !document.documentElement.hasAttribute('data-shifting');
    loadRing(firstVisit && !reduced());
    if (firstVisit) save('studio-intro', 'seen');
  }
  root.dataset.mounted = 'true';
  measure();
  const saved = take(key);
  if (saved && anchors.includes(id)) {
    save(key, '');
    const back = JSON.parse(saved);
    if (anchors[back.index] === id) {
      scrollTo(0, back.position * unit);
      paint();
      const focus = back.target === 'preview' ? previews[back.index] : get('.' + back.target);
      focus?.focus({ preventScroll: true });
    }
  }
  return () => {
    delete root.dataset.mounted;
    frames.disconnect();
    root.style.removeProperty('--visible-height');
    studioObserver.disconnect();
    studio.removeAttribute('data-reading');
    events.abort();
    ring?.dispose();
    delete document.body.dataset.tone;
    for (const block of copy.flat()) block.style.removeProperty('mask-image');
    for (const panel of panels) {
      delete panel.dataset.flow;
      panel.style.removeProperty('--arrive');
      panel.style.removeProperty('--leave');
    }
  };
}
