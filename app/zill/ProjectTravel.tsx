'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { artwork, galleries, getViewer, returnToWork } from '../work/galleries';
import crops from '../work/coverCrops.json';
import { motionEnabled } from '../sceneMotion';

const tick = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

function destination(target: EventTarget | null) {
  if (!(target instanceof Element)) return;
  const link = target.closest<HTMLAnchorElement>('.zRail a[href],a[data-return]');
  if (!link || link.target || link.origin !== location.origin) return;
  const back = link.hasAttribute('data-return');
  const url = new URL(back ? location.href : link.href);
  const [, base, slug, id] = url.pathname.split('/');
  const view = id ? getViewer(id) : 'proof';
  const gallery = galleries.find((g) => g.slug === slug);
  if (base !== 'work' || !view || !gallery) return;
  const [cover, , screen] = gallery.frames[0];
  const crop = view === 'proof' && screen ? crops[slug as keyof typeof crops] : undefined;
  return {
    link,
    view,
    slug,
    back,
    preview: !!id,
    crop,
    src: artwork(crop ? screen : cover),
    backdrop: crop ? artwork(cover.replace('0.webp', '-backdrop.webp')) : '',
  };
}

// Move a crop and its photograph independently. Only the mask changes aspect ratio.
function framing(node: Element, slug: string, view: string, image: HTMLImageElement, crop?: number[]) {
  const card = node.hasAttribute('data-project-card');
  const rect = node.getBoundingClientRect();
  // Mirror the focus lift and texture crop in gallery.glsl on the first frame.
  const lens = card && node.closest('.zRail')?.querySelector('canvas[data-ready]');
  const hot = lens ? Number(node.getAttribute('data-lift')) : 0;
  const lift = (hot * rect.width) / 1.132;
  const width = rect.width + 0.044 * lift;
  const height = rect.height + 0.044 * 1.288 * lift;
  const x = rect.x - (width - rect.width) / 2;
  const y = rect.y - (height - rect.height) / 2 - lift * 0.05;
  const radius = card
    ? width * 0.042
    : parseFloat(getComputedStyle(view === 'pair' ? node.parentElement! : node).borderTopLeftRadius);
  const w = image.naturalWidth,
    h = image.naturalHeight;
  const cover = Math.max(width / w, height / h);
  const zoom = lens ? 0.98 - 0.055 * hot : 1;
  let scale = cover / zoom;
  let left =
    x + (width - w * cover) * (card && slug === 'forma-75' ? 0.68 : 0.5) + (w * (cover - scale)) / 2;
  let top =
    y + (height - h * scale) * (!card && view === 'proof' ? (slug === 'korr' ? 0.38 : 0.46) : 0.5);
  let reveal = 'inset(0px 0px 0px 0px round 0px)';
  if (crop && card) {
    // Project the same screenshot into the 1920 × 1200 artwork used by
    // finance-assets.mjs, then let its clipped edges unfold in the gallery.
    const [l, t, r, b] = crop.map((value) => (value * w) / 896);
    const unit = Math.max(width / 1920, height / 1200) / zoom;
    scale = (1440 * unit) / (r - l);
    left = x + width / 2 - ((l + r) / 2) * scale;
    top = y + height / 2 - 85 * unit - ((t + b) / 2) * scale;
    reveal =
      'inset(' +
      [t, w - r, h - b, l].map((n) => n + 'px').join(' ') +
      ' round ' +
      (22 * unit) / scale +
      'px)';
  } else if (crop) {
    const box = node.querySelector('img')!.getBoundingClientRect();
    scale = Math.min(box.width / w, box.height / h);
    left = box.left + (box.width - w * scale) / 2;
    top = box.top + (box.height - h * scale) / 2;
  }
  return {
    reveal,
    clipPath:
      'inset(' +
      [y, innerWidth - x - width, innerHeight - y - height, x].map((n) => n + 'px').join(' ') +
      ' round ' +
      radius +
      'px)',
    transform: 'translate3d(' + left + 'px,' + top + 'px,0) scale(' + scale + ')',
  };
}

export default function ProjectTravel() {
  const router = useRouter();
  useEffect(() => {
    const events = new AbortController();
    const { signal } = events;
    let warm: HTMLImageElement | undefined;
    let active: HTMLElement | undefined;
    const prepare = (event: Event) => {
      const trip = destination(event.target);
      if (!trip || trip.back || !motionEnabled() || trip.link.getAttribute('aria-current') === 'false')
        return;
      if (warm?.getAttribute('src') !== trip.src) {
        warm = new Image();
        warm.src = trip.src;
        void warm.decode().catch(() => {});
      }
      router.prefetch(trip.link.pathname);
    };

    async function travel(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button ||
        e.altKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.metaKey ||
        active ||
        !motionEnabled()
      )
        return;
      const trip = destination(e.target);
      if (!trip) return;
      const { link, view, slug, back, src, crop, backdrop } = trip;
      const card = '[data-project-card="' + slug + '"]';
      const plate = 'main[data-project="' + slug + '"] [data-plate]';
      const source =
        back && view === 'folio'
          ? (document
              .elementFromPoint(innerWidth * 0.67, innerHeight * 0.5)
              ?.closest('[data-frame] button') ?? document.querySelector(plate))
          : document.querySelector(back ? plate : card);
      if (!source) return;
      e.preventDefault();
      const href = link.pathname + link.search + link.hash;
      if (!back)
        history.replaceState(
          null,
          '',
          trip.preview ? returnToWork(view, slug) : '/?pick=' + slug + '#work',
        );
      const layer = document.createElement('div');
      active = layer;
      layer.setAttribute('aria-hidden', 'true');
      layer.className = 'zTravel';
      const wash = document.createElement('div'),
        mask = document.createElement('div');
      const photo = warm?.getAttribute('src') === src ? warm : new Image();
      warm = undefined;
      if (!photo.src) photo.src = src;
      const field = document.createElement('div');
      if (crop) {
        field.style.cssText = 'position:absolute;inset:0;background:center/cover url("' + backdrop + '")';
        photo.style.position = 'relative';
        photo.style.filter = 'drop-shadow(0 8px 18px #03061754)';
        mask.append(field);
      }
      mask.append(photo);
      layer.append(wash, mask);
      document.body.append(layer);
      const stop = new AbortController();
      const clear = () => {
        stop.abort();
        layer.remove();
        if (active === layer) active = undefined;
      };
      const timeout = window.setTimeout(clear, 3400);
      const prevent = (event: Event) => event.preventDefault();
      window.addEventListener('wheel', prevent, { signal: stop.signal, passive: false });
      window.addEventListener('resize', clear, { signal: stop.signal, once: true });
      try {
        const enter = wash.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 190,
          fill: 'both',
          easing: 'ease-in',
        });
        const decoded = photo.decode().catch(() => {});
        if (crop) await Promise.race([decoded, new Promise((resolve) => setTimeout(resolve, 700))]);
        else await Promise.race([decoded, enter.finished]);
        const start = photo.naturalWidth ? framing(source, slug, view, photo, crop) : null;
        if (start && source.getBoundingClientRect().bottom > 0) {
          mask.style.clipPath = start.clipPath;
          photo.style.transform = start.transform;
          if (crop) {
            mask.style.opacity = '1';
            photo.style.clipPath = start.reveal;
            field.style.opacity = back ? '0' : '1';
          } else
            mask.animate([{ opacity: 0 }, { opacity: 1 }], { duration: back ? 175 : 95, fill: 'both' });
        }
        await enter.finished;
        if (signal.aborted) return;
        router.push(href, { scroll: false });
        const target = back ? card : plate;
        while (layer.isConnected && !document.querySelector(target)) await tick();
        if (!layer.isConnected) return;
        const dest = document.querySelector<HTMLElement>(target)!;
        if (back) document.getElementById('work')?.scrollIntoView({ behavior: 'instant' });
        else window.scrollTo({ top: 0, behavior: 'instant' });
        await tick();
        await tick();
        if (!layer.isConnected) return;
        if (!start || !mask.style.clipPath) {
          await layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished;
          return;
        }
        const landing = crop && !back ? dest.querySelector('img') : null;
        if (landing) {
          await landing.decode().catch(() => {});
          await tick();
          if (!layer.isConnected) return;
        }
        const end = framing(dest, slug, view, photo, crop);
        const duration = back ? 745 : 850;
        const timing = { duration, easing: 'cubic-bezier(.55,.045,.13,1)', fill: 'forwards' } as const;
        if (!back) {
          // Keep the landing photo from showing behind the moving crop.
          const hidden = (landing || dest).animate(
            [{ visibility: 'hidden' }, { visibility: 'hidden' }],
            landing ? { duration, fill: 'forwards' } : duration * 0.81,
          );
          stop.signal.addEventListener('abort', () => hidden.cancel(), { once: true });
          dest
            .closest('main')
            ?.querySelector('h1')
            ?.animate(
              [
                { clipPath: 'inset(-10% -10% 110%)', translate: '0 .24em' },
                { clipPath: 'inset(-10%)', translate: '0 0' },
              ],
              {
                delay: duration * 0.57,
                duration: 530,
                easing: 'cubic-bezier(.22,.74,.15,1)',
                fill: 'backwards',
              },
            );
        }
        mask.animate([{ clipPath: start.clipPath }, { clipPath: end.clipPath }], timing);
        const move = photo.animate(
          [{ transform: start.transform }, { transform: end.transform }],
          timing,
        );
        if (crop) {
          photo.animate([{ clipPath: start.reveal }, { clipPath: end.reveal }], timing);
          field.animate([{ opacity: back ? 0 : 1 }, { opacity: back ? 1 : 0 }], {
            ...timing,
            delay: duration * 0.38,
            duration: duration * 0.6,
          });
        }
        wash.animate([{ opacity: 1 }, { opacity: 0 }], {
          delay: duration * 0.47,
          duration: duration * 0.53,
          easing: 'ease-out',
          fill: 'forwards',
        });
        if (crop) await move.finished;
        else
          await layer.animate([{ opacity: 1 }, { opacity: 0 }], {
            delay: duration * 0.79,
            duration: duration * 0.26,
            fill: 'forwards',
          }).finished;
        if (e.detail === 0)
          document
            .querySelector<HTMLElement>(back ? '.zView' : '[data-return]')
            ?.focus({ preventScroll: true });
      } finally {
        clearTimeout(timeout);
        stop.abort();
        clear();
      }
    }
    document.addEventListener('pointerover', prepare, { signal });
    document.addEventListener('focusin', prepare, { signal });
    document.addEventListener('click', travel, { signal });
    return () => {
      events.abort();
      active?.remove();
    };
  }, [router]);
  return null;
}
