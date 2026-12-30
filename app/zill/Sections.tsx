'use client';

import { useEffect, useRef, useState } from 'react';
import { motionPreference } from '../motionPreference';
import { clamp, ease, mountReed } from './optics';

const strokes = [
  <path key="identity" d="M5 36V14L23 4v22L5 36zm18-10 18-10v22L23 48zM34 9 16 19v22" />,
  <g key="web">
    <rect x="4" y="8" width="40" height="32" rx="3" />
    <path d="M4 17h40M18 17v23M9 12.5h2m3 0h2" />
  </g>,
  <path key="motion" d="M5 7v34l25-17L5 7Z M17 7l25 17-25 17" />,
  <path key="launch" d="M4 41 38 7M14 7h24v24M17 41l12-12M5 28l12-12" />,
  <path key="software" d="m24 5 20 11-20 11L4 16 24 5ZM4 24l20 11 20-11M4 32l20 11 20-11" />,
  <path
    key="support"
    d="M6 22A18 18 0 0 1 38 13L42 18M42 6v12H30m12 8a18 18 0 0 1-32 9l-4-5m0 12V30h12"
  />,
];

type Service = { slug: string; title: string; description: string; items: string[]; action: string };

export function Exposure({ services, initial }: { services: Service[]; initial?: number }) {
  const [hover, select] = useState(Math.max(initial ?? 0, 0));
  const [expanded, expand] = useState<number | null>(
    initial !== undefined && initial >= 0 ? initial : null,
  );
  const Heading = initial === undefined ? 'h2' : 'h1';
  useEffect(() => {
    if (initial === undefined || initial < 0) return;
    const tile = document.getElementById('scope-' + initial)?.parentElement;
    if (tile && tile.getBoundingClientRect().bottom > innerHeight - 85)
      tile.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [initial]);
  function choose(i: number | null) {
    expand(i);
    if (initial !== undefined)
      history.replaceState(null, '', i === null ? '/services' : '/services/' + services[i].slug);
  }
  const selected = expanded ?? hover;
  const current = services[selected];
  function toggle(i: number) {
    select(i);
    choose(expanded === i ? null : i);
  }
  function tile(service: Service, i: number) {
    const open = i === expanded;
    return (
      <article
        className="zService"
        key={service.title}
        data-lit={selected === i}
        data-expanded={open}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse' && expanded === null) select(i);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.currentTarget.querySelector('button')?.focus({ preventScroll: true });
            choose(null);
          }
        }}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={'scope-' + i}
          onFocus={() => {
            if (expanded === null) select(i);
          }}
          onClick={(e) => {
            const tile = e.currentTarget.parentElement!;
            toggle(i);
            if (!open && matchMedia('(max-width:760px), (max-aspect-ratio:9/10)').matches) {
              const bottom =
                tile.getBoundingClientRect().top + Math.max(245, Math.min(270, innerHeight * 0.31));
              if (bottom > innerHeight - 92)
                window.scrollBy({
                  top: bottom - innerHeight + 105,
                  behavior: motionPreference().matches ? 'instant' : 'smooth',
                });
            }
          }}
        >
          <svg
            viewBox="0 0 48 50"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {strokes[i]}
          </svg>
          <span>{service.title}</span>
          <i aria-hidden="true" />
        </button>
        <div className="zScope" id={'scope-' + i} inert={!open}>
          <p>{service.description}</p>
          <a className="zProject" href={'/enquire?need=' + encodeURIComponent(service.title)}>
            Let’s talk <span>↗</span>
          </a>
        </div>
      </article>
    );
  }
  return (
    <section id="services" className="zBlock">
      <div className="zMist" aria-hidden="true" />
      <div className="zTop">
        <Heading>Services</Heading>
        <a className="zProject" href="/enquire?from=services">
          Plan a project ↗
        </a>
      </div>
      <div className="zPanes" data-choice={expanded ?? ''}>
        <div className="zServiceRow">{services.slice(0, 4).map(tile)}</div>
        <div className="zServiceRow">{services.slice(4).map((service, i) => tile(service, i + 4))}</div>
        <div className="zRead" aria-live="polite">
          <small>0{selected + 1} / 06</small>
          <p key={selected + '-' + expanded}>
            {expanded === null ? current.description : current.items.join(' · ')}
          </p>
          <button onClick={() => toggle(selected)}>
            {expanded === null ? 'View scope ↗' : 'Close scope ×'}
          </button>
        </div>
      </div>
    </section>
  );
}

const steps = [
  ['Discover', 'We find out who you want to reach and what sets you apart.', '/process/discover.webp'],
  ['Design', 'We test the identity on packaging, in motion and on screen.', '/process/design.webp'],
  ['Develop', 'We build the site and refine how the brand moves.', '/art/korr-selection.webp'],
  ['Launch', 'We test across devices, go live and stay on for support.', '/process/launch.webp'],
];

export function Studio() {
  const [index, setIndex] = useState(0);
  const [name, copy, art] = steps[index];
  const [previous, setPrevious] = useState(0);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = section.current!;
    const mode = motionPreference();
    const tone = new URLSearchParams(location.search).get('studio');
    if (tone === 'glacier' || tone === 'ink') el.dataset.tone = tone;
    const services = document.getElementById('services')!;
    const contact = document.getElementById('contact')!;
    const page = el.querySelector<HTMLElement>('.zStudioPage')!;
    const invitation = contact.querySelector<HTMLElement>('.zContactPage')!;
    const topLinks = invitation.querySelector<HTMLElement>('.zTop')!;
    const inviteButton = invitation.querySelector<HTMLElement>('.zButton')!;

    // Section boxes are anchors. Only their inner surfaces move, so their
    // measured positions never include a transform from the previous frame.
    let previousEntry = -1;
    function layout() {
      const h = innerHeight;
      const { top, height } = el.getBoundingClientRect();
      const next = contact.getBoundingClientRect().top;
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
      const shrink = 1 - 0.205 * round - 0.14 * ease((leave - 0.26) / 0.72);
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
    }
    function revealFocus(e: FocusEvent) {
      if (!(e.target instanceof HTMLElement) || !e.target.matches(':focus-visible')) return;
      const anchor = e.currentTarget as HTMLElement;
      if (
        anchor.getBoundingClientRect().top > 1 ||
        (anchor === el && contact.getBoundingClientRect().top < innerHeight - 1)
      ) {
        anchor.scrollIntoView({ behavior: 'instant' });
      }
    }
    el.addEventListener('focusin', revealFocus);
    contact.addEventListener('focusin', revealFocus);
    const observer = new ResizeObserver(layout);
    observer.observe(services);
    observer.observe(el);
    layout();
    window.addEventListener('scroll', layout, { passive: true });
    window.addEventListener('resize', layout);
    mode.addEventListener('change', layout);
    return () => {
      observer.disconnect();
      el.removeEventListener('focusin', revealFocus);
      contact.removeEventListener('focusin', revealFocus);
      window.removeEventListener('scroll', layout);
      window.removeEventListener('resize', layout);
      mode.removeEventListener('change', layout);
    };
  }, []);
  return (
    <section id="studio" ref={section}>
      <div className="zBlock zStudioPage">
        <div className="zTop">
          <h2>
            <span>Studio</span>
          </h2>
        </div>
        <div className="zBoard">
          <div className="zPeople">
            <small>Co-founders</small>
            <h3>
              Kifayatullah
              <br />
              &amp; Snehal
            </h3>
          </div>
          <div className="zNote">
            <p>
              From the first sketch to the live site, you work with the people who design and build it.
            </p>
            <a className="zProject" href="/enquire">
              Let’s talk ↗
            </a>
          </div>
          <button
            type="button"
            id="process"
            className="zPhase"
            onClick={() => {
              setPrevious(index);
              setIndex((index + 1) % steps.length);
            }}
          >
            <span className="zFrame" style={{ backgroundImage: 'url(' + steps[previous][2] + ')' }} />
            <span className="zFrame" key={art} style={{ backgroundImage: 'url(' + art + ')' }} />
            <small>Our process &nbsp; 0{index + 1} / 04</small>
            <span className="zPhaseCopy" key={name} aria-live="polite">
              <strong>{name}</strong>
              <span>{copy}</span>
            </span>
            <i aria-label="Next step">→</i>
            <span aria-hidden="true" className="zTrack">
              <span style={{ translate: index * 100 + '%' }} />
            </span>
          </button>
          <a
            className="zStamp"
            href="#home"
            aria-label="Zill home"
            onPointerMove={(event) => {
              if (event.pointerType !== 'mouse' || motionPreference().matches) return;
              const tile = event.currentTarget;
              const r = tile.getBoundingClientRect();
              tile.style.setProperty('--lens', ((event.clientX - r.left) / r.width - 0.5) * 32 + '%');
            }}
            onPointerLeave={(event) => event.currentTarget.style.removeProperty('--lens')}
          >
            <span className="zMark" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    const mode = motionPreference();
    const update = () => setQuiet(mode.matches);
    update();
    mode.addEventListener('change', update);
    const dispose = mountReed(canvas.current!, mode);
    return () => {
      mode.removeEventListener('change', update);
      dispose();
    };
  }, []);
  return (
    <section id="contact">
      <div className="zBlock zContactPage">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="zTop">
          <a href="#home" className="zMark" aria-label="Zill home" />
          <button onClick={() => motionPreference().toggle()}>
            {quiet ? 'Enable motion' : 'Reduce motion'}
          </button>
        </div>
        <div className="zInvite">
          <h2>Let’s talk.</h2>
          <p>
            Tell us what you’re planning. We’ll put together a free quote with scope, timing and cost.
          </p>
          <a href="/enquire" className="zButton zProject">
            Plan a project ↗
          </a>
        </div>
        <footer>
          <span>© Zill Studios</span>
          <a href="/work">All projects ↗</a>
          <a href="#home">Back to top ↑</a>
        </footer>
      </div>
    </section>
  );
}
