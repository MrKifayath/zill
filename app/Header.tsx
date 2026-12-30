'use client';

import { useEffect, useRef } from 'react';

const links = ['Work', 'Services', 'Process', 'Studio'];

export function Logo({ home = false }: { home?: boolean }) {
  return (
    <a className="logo" href={home ? '#home' : '/#home'} aria-label="Studio home">
      {'// Studio'}
    </a>
  );
}

export default function Header({ light = false, home = false, quiet = false }: {
  light?: boolean; home?: boolean; quiet?: boolean;
}) {
  const menu = useRef<HTMLDialogElement>(null);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = bar.current!;
    const article = document.getElementById('study');
    const sections = Array.from(header.querySelectorAll<HTMLAnchorElement>('nav a'))
      .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }));
    let active: HTMLAnchorElement | undefined;
    function update() {
      if (article) {
        header.toggleAttribute('data-reading', article.getBoundingClientRect().top <= Math.max(110, innerHeight * .14));
      }
      if (!home || quiet) return;
      const line = innerHeight * .28;
      const current = sections.findLast(({section}) => section && section.getBoundingClientRect().top <= line)?.link;
      if (active === current) return;
      active?.removeAttribute('aria-current');
      current?.setAttribute('aria-current', 'location');
      active = current;
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      active?.removeAttribute('aria-current');
    };
  }, [home, quiet]);
  const prefix = home ? '#' : '/#';
  return (
    <header ref={bar} className={light ? 'light' : ''}>
      <Logo home={home} />
      <nav aria-label="Main">
        {links.map((name) => (
          <a key={name} className="desktop" href={prefix + name.toLowerCase()}>
            {name}
          </a>
        ))}
        <button className="mobile" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
          Menu
        </button>
        <a className="talk" href={prefix + 'contact'}>
          Let’s talk <span>↓</span>
        </a>
      </nav>
      <noscript>
        <a className="mobile" href="/work">
          Work
        </a>
      </noscript>
      <dialog
        aria-label="Menu"
        ref={menu}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a,button')) menu.current?.close();
        }}
      >
        <div>
          <Logo home={home} />
          <button>Close ×</button>
        </div>
        {[...links, 'Let’s talk'].map((name) => (
          <a key={name} href={prefix + (name === 'Let’s talk' ? 'contact' : name.toLowerCase())}>
            {name} <span>↓</span>
          </a>
        ))}
        {home && !quiet && (
          <button className="menu-replay" onClick={() => document.querySelector<HTMLButtonElement>('.replay')?.click()}>
            ↻ Replay intro
          </button>
        )}
      </dialog>
    </header>
  );
}
