'use client';

import { useRouter } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';

const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

function bounds(node: Element) {
  const { x, y, width, height } = node.getBoundingClientRect();
  return {
    transform: 'translate3d(' + x + 'px,' + y + 'px,0)',
    width: width + 'px',
    height: height + 'px',
    borderRadius: getComputedStyle(node).borderTopLeftRadius,
  };
}

export default function StudioLink({ back = false, children, className }: {
  back?: boolean;
  children: ReactNode;
  className: string;
}) {
  const router = useRouter();
  const href = back ? '/#studio' : '/founders';
  const warm = () => router.prefetch(back ? '/' : href);

  async function travel(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        event.defaultPrevented || !Element.prototype.animate) return;
    const source = back ? document.querySelector('[data-founders-mast]') : event.currentTarget;
    if (!source) return;
    event.preventDefault();
    if (document.querySelector('.atelierTravel')) return;
    const keyboard = event.detail === 0;
    const layer = document.createElement('div');
    layer.className = 'atelierTravel';
    layer.setAttribute('aria-hidden', 'true');
    const wash = document.createElement('div');
    const photo = document.createElement('div');
    const start = bounds(source);
    Object.assign(photo.style, start);
    layer.append(wash, photo);
    document.body.append(layer);
    const clear = () => layer.remove();
    const timer = setTimeout(clear, 4200);
    window.addEventListener('resize', clear, {once:true});
    try {
      const enter = {duration: 185, fill: 'both' as const};
      photo.animate([{opacity:0},{opacity:1}], enter);
      await wash.animate([{opacity:0},{opacity:1}], enter).finished;
      if (!back && location.hash !== '#studio') history.replaceState(null, '', '#studio');
      router.push(href, {scroll:false});
      // The layer lives outside both route trees until the destination has settled.
      const selector = back ? '#studio .zPeople' : '[data-founders-mast]';
      while (layer.isConnected && !document.querySelector(selector)) await frame();
      const target = document.querySelector<HTMLElement>(selector);
      if (!layer.isConnected || !target) return;
      if (back) document.getElementById('studio')?.scrollIntoView({behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
      await frame();
      await frame();
      if (!layer.isConnected) return;
      const duration = 920;
      const easing = 'cubic-bezier(.55,.025,.14,1)';
      wash.animate([{opacity:1},{opacity:0}],{delay:430,duration:490,fill:'forwards'});
      photo.animate([{opacity:1},{opacity:0}],{delay:680,duration:300,fill:'forwards'});
      await photo.animate([start,bounds(target)],{duration,easing,fill:'forwards'}).finished;
      await Promise.all(layer.getAnimations({subtree:true}).map(a=>a.finished));
      if (keyboard) (back ? target : document.querySelector<HTMLElement>('[data-founders-mast] h1'))?.focus({preventScroll:true});
    } finally {
      clearTimeout(timer);
      window.removeEventListener('resize',clear);
      clear();
    }
  }

  return <a className={className} href={href} onPointerEnter={warm} onFocus={warm} onClick={travel}>{children}</a>;
}
