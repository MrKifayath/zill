'use client';

import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { glide, motionEnabled, movePlane } from './sceneMotion';

type Scene = {
  to: string;
  kind: 'compose' | 'contact' | 'expand' | 'return' | 'next';
  rect: DOMRect;
  radius: string;
  copy: HTMLElement;
  project?: string;
};

function cover(path: string) {
  const link = document.querySelector<HTMLElement>(
    `.index a[href="${path}"],.gallery .preview[href="${path}"]`,
  );
  // Measure the full preview frame, including the space around the landing page.
  if (link?.matches('.preview')) return link;
  return link?.querySelector<HTMLElement>('img') || link;
}

function snapshot(to: URL, from: string): Scene | null {
  if (!motionEnabled() || from === to.pathname) return null;
  const dest = to.pathname;
  const project = /^\/work\/[\w-]+$/;
  function capture(kind: Scene['kind'], source: string, art?: Element | null, slug?: string) {
    const node = document.querySelector<HTMLElement>(source);
    if (!node || !art) return null;
    const rect = art.getBoundingClientRect();
    if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return null;
    // Only keep the departing scene during the pan. This copy never takes
    // focus, handles clicks, or participates in the new route's layout.
    const copy = node.cloneNode(true) as HTMLElement;
    copy.inert = true;
    copy.setAttribute('aria-hidden','true');
    copy.classList.add('scene-copy');
    const frame = node.getBoundingClientRect();
    copy.style.top = frame.top+'px';
    // The sticky stage inherits its height from .reel, outside the snapshot.
    if (node.matches('.stage')) copy.style.height = frame.height+'px';
    copy.querySelectorAll('.scene-overlay,.plane,.hero,noscript').forEach(el => el.remove());
    const glass = node.querySelector<HTMLCanvasElement>('.work-pane canvas');
    if (glass?.width) copy.querySelector('canvas')?.getContext('2d')?.drawImage(glass,0,0);
    copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    copy.removeAttribute('id');
    return { kind, to:dest, rect, radius:getComputedStyle(art).borderRadius, copy, project:slug };
  }
  if (dest === '/enquire' && from === '/') {
    return capture('compose','#contact',document.querySelector('#contact .plane'));
  }
  if (from === '/enquire' && dest === '/' && to.hash === '#contact') {
    return capture('contact','.desk',document.querySelector('.desk .plane'));
  }
  if (project.test(dest)) {
    if (project.test(from)) return capture('next','.case',document.querySelector('.case-art'));
    return capture('expand',from==='/work' ? '.index' : '.stage',cover(dest));
  }
  if (project.test(from) && (dest === '/' || dest === '/work')) {
    return capture('return','.case',document.querySelector('.case-art'),from);
  }
  return null;
}

const travel = 980;

// The gallery and the storefront use the same studio shot. Match the board
// and wordmark to their separate positions in the 1280 × 800 landing capture.
function zoomForma(art: HTMLElement, gallery: HTMLElement, back: boolean) {
  const screen = art.querySelector<HTMLElement>('.forma-screen');
  const source = gallery.querySelector<HTMLElement>('.forma-poster');
  if (!screen || !source) return;
  const image = screen.querySelector('img')!;
  const landing = image.getBoundingClientRect();
  const poster = source.cloneNode(true) as HTMLElement;
  // Extend the lavender backdrop across the moving edge of the cover.
  const wash = document.createElement('div');
  wash.className = 'forma-wash';
  screen.before(wash);
  screen.append(poster);
  const timing = { duration: travel, easing: glide, direction: back ? 'reverse' : 'normal' } as const;
  wash.animate([{opacity:1}, {opacity:0}], timing);
  image.animate([{opacity:0}, {opacity:0, offset:.68}, {opacity:1}], timing);
  for (const layer of poster.children) {
    const box = layer.getBoundingClientRect();
    const board = layer.tagName === 'IMG';
    const x = landing.left + landing.width * .5 - box.left - box.width / 2;
    const y = landing.top + landing.height * (board ? .581 : .268) - box.top - box.height / 2;
    const scale = landing.width * (board ? .644 : .76) / box.width;
    const end = {transform:`translate(${x}px,${y}px) scale(${scale})`};
    layer.animate([{transform:'none'}, {...end, offset:.81}, end], timing);
  }
  const fade = poster.animate([{opacity:1}, {opacity:1, offset:.76}, {opacity:0}], {
    ...timing, fill:'both',
  });
  fade.onfinish = () => {
    poster.remove();
    wash.remove();
  };
}

function play(scene: Scene) {
  const { copy, kind, rect } = scene;
  const back = kind==='contact' || kind==='return';
  if (back && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  if (!back) window.scrollTo(0,0);
  const destination = document.querySelector<HTMLElement>(back ? 'main' : '.case,.desk');
  if (!destination) return;
  const pan = kind==='compose' || kind==='contact';
  const plane = destination.querySelector<HTMLElement>('.plane');
  const target = kind==='return' ? cover(scene.project!) : destination.querySelector<HTMLElement>('.case-art');
  if ((pan && !plane) || (!pan && !target)) return;
  const overlay = document.createElement('div');
  overlay.className = 'scene-overlay';
  overlay.inert = true;
  overlay.append(copy);
  if (pan || back) document.body.append(overlay);
  else destination.append(overlay);
  const options = {duration:travel, easing:glide, fill:'both' as const};
  if (pan && plane) {
    movePlane(plane,rect,travel);
    copy.animate([
      {transform:'translateX(0)',opacity:1},
      {transform:back ? 'translateX(64vw)' : 'translateX(-59vw)',opacity:0},
    ], {...options,duration:820});
    if (back) {
      for (const el of destination.querySelectorAll('#contact > div:first-child,#contact footer')) {
        el.animate([{transform:'translateX(-50vw)',opacity:0},{transform:'none',opacity:1}],
          {duration:940,easing:glide});
      }
    }
  } else if (target) {
    const box = back ? target.getBoundingClientRect() : rect;
    const art = back ? copy.querySelector<HTMLElement>('.case-art')! : target;
    const bounds = art.getBoundingClientRect();
    const cropped = {
      inset: [box.top-bounds.top,bounds.right-box.right,bounds.bottom-box.bottom,box.left-bounds.left]
        .map(value=>value+'px').join(' '),
      borderRadius: back ? getComputedStyle(target).borderRadius : scene.radius,
    };
    const full = {inset:'0px 0px 0px 0px',borderRadius:'0px'};
    if (back || copy.matches('.stage')) zoomForma(art, back ? target : copy, back);
    const screen = art.querySelector<HTMLElement>('.korr-screen img');
    const thumbnail = (back ? target : copy).querySelector<HTMLElement>('.korr-screen img');
    if (screen && thumbnail && (back || copy.matches('.stage'))) {
      const tilt = { transform: getComputedStyle(thumbnail).transform };
      const flat = { transform: 'none' };
      screen.animate(back ? [flat, tilt] : [tilt, flat], options);
    }
    if (kind==='next') {
      art.animate([{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0 0 0 0)'}], options);
    } else {
      art.animate(back ? [full,cropped] : [cropped,full],options);
    }
    // Move the colour boundary across the wordmark with the photo edge.
    if (copy.matches('.stage') && box.left > 0) {
      const logo = document.querySelector<HTMLElement>('header.light > .logo');
      if (logo) {
        const offset = innerWidth + logo.getBoundingClientRect().left;
        logo.animate([box.left, bounds.left].map(x => ({
          backgroundPositionX: (x - offset) + 'px',
        })), { duration:travel, easing:glide });
      }
    }
    if (back) {
      copy.style.background = 'transparent';
      copy.querySelectorAll('.case-copy,a').forEach(el => el.animate(
        [{opacity:1},{opacity:0,transform:'translateY(18px)'}],{...options,duration:290},
      ));
    } else if (!copy.matches('.stage')) {
      const text = copy.querySelector('.case-copy') || copy;
      text.animate([{opacity:1},{opacity:0,transform:'translateX(-5vw)'}],{...options,duration:610});
    }
    // Leave the gallery still until the expanding artwork has covered it.
    if (!copy.matches('.stage')) {
      overlay.animate([{opacity:1},{opacity:0}],{...options,delay:720,duration:260});
    }
  }
  const remove = () => overlay.remove();
  const timer = window.setTimeout(remove,travel+20);
  return () => { clearTimeout(timer); remove(); };
}

// Next keeps this layout across route changes. Read the original rectangle
// before navigation, then measure its counterpart after the new page commits.
export default function Scenes() {
  const path = usePathname();
  const pending = useRef<Scene | null>(null);
  const current = useRef(path);
  useLayoutEffect(() => {
    current.current = path;
    motionEnabled();
    const scene = pending.current;
    pending.current = null;
    if (scene?.to === path) return play(scene);
  },[path]);

  // Keep the original registration order. Reattaching popstate after each
  // route lets the router replace the outgoing DOM before we can measure it.
  useLayoutEffect(() => {
    const events = new AbortController();
    const options = {capture:true, signal:events.signal};
    function store(url: URL) {
      if (url.origin === location.origin) pending.current = snapshot(url,current.current);
    }
    document.addEventListener('click',event => {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
          !(event.target instanceof Element)) return;
      const a = event.target.closest<HTMLAnchorElement>('a[href]');
      if (a && !a.target && !a.hasAttribute('download')) {
        if (a.closest('#contact') && a.pathname === '/enquire' && location.hash !== '#contact') {
          history.replaceState(history.state,'','#contact');
        }
        store(new URL(a.href));
      }
    },options);
    window.addEventListener('popstate',() => store(new URL(location.href)),options);
    return () => events.abort();
  },[]);
  return null;
}
