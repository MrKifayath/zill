'use client';

import StudioLink from "../founders/StudioLink";
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motionPreference } from '../motionPreference';
import { mountReed } from './optics';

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

export function Exposure({ services }: { services: Service[] }) {
  const [hover, select] = useState(0);
  const [expanded, expand] = useState<number | null>(null);
  useEffect(() => {
    function syncService() {
      const index = services.findIndex(({ slug }) => location.hash === '#services/' + slug);
      if (index < 0 && location.hash !== '#services') return;
      select(Math.max(index, 0));
      expand(index < 0 ? null : index);
    }
    syncService();
    window.addEventListener('hashchange', syncService);
    return () => window.removeEventListener('hashchange', syncService);
  }, [services]);
  function choose(i: number | null) {
    expand(i);
    if (location.hash.startsWith('#services'))
      history.replaceState(null, '', i === null ? '#services' : '#services/' + services[i].slug);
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
          <p>
            {service.slug === 'websites' ? (
              <>
                We build <a href="/services/interactive-websites">interactive websites</a> and{' '}
                <a href="/services/ecommerce">online&nbsp;stores</a> where people can explore a product,
                compare options and place an order.
              </>
            ) : service.slug === 'software-automation' ? (
              <>
                We design <a href="/services/dashboard-design">merchant and admin dashboards</a> and
                connect your order, billing and payment systems.
              </>
            ) : service.description}
          </p>
          <div className="zScopeLinks">
            <a className="zExplore" href={'/services/' + service.slug} aria-label={'Explore service: ' + service.title}>
              <span>Explore service</span>
              <span aria-hidden="true">→</span>
            </a>
            <a className="zProject" href={'/enquire?need=' + encodeURIComponent(service.title)}>
              Let’s create <span>↗</span>
            </a>
          </div>
        </div>
      </article>
    );
  }
  return (
    <section id="services" className="zBlock">
      {services.map(({ slug }) => (
        <span key={slug} id={'services/' + slug} className="zServiceAnchor" aria-hidden="true" />
      ))}
      <div className="zMist" aria-hidden="true" />
      <div className="zTop">
        <h2>
          <a href="/services" aria-label="Explore all services">
            Services
          </a>
        </h2>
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
  ['Discover', 'We find out who you want to reach and what sets you apart.', 'left top'],
  ['Design', 'We test the identity on packaging, in motion and on screen.', 'right top'],
  ['Develop', 'We build the site and refine how the brand moves.', 'left bottom'],
  ['Launch', 'We test across devices, go live and stay on for support.', 'right bottom'],
];

export function Studio() {
  const [index, setIndex] = useState(0);
  const [name, copy, frame] = steps[index];
  const [previous, setPrevious] = useState(0);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = section.current!;
    const tone =
      process.env.NEXT_PUBLIC_ZILL_STUDIES === 'true' &&
      new URLSearchParams(location.search).get('studio');
    if (tone === 'glacier' || tone === 'ink') el.dataset.tone = tone;
    const contact = document.getElementById('contact')!;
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
    return () => {
      el.removeEventListener('focusin', revealFocus);
      contact.removeEventListener('focusin', revealFocus);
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
          <StudioLink className="zPeople">
            <span>Founders</span>
            <i aria-hidden="true">↗</i>
          </StudioLink>
          <div className="zNote">
            <p>
              Zill Studios is based in India. We design and build with teams around the world.
            </p>
            <a className="zProject" href="/enquire">
              Let’s create ↗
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
            <span className="zFrame" style={{ '--frame': steps[previous][2] } as CSSProperties} />
            <span className="zFrame" key={frame} style={{ '--frame': frame } as CSSProperties} />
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
  useEffect(() => {
    const mode = motionPreference();
    const surface = canvas.current!;
    let dispose: (() => void) | undefined;
    const preload = new IntersectionObserver(
      (entries) => {
        if (!dispose && entries.some((entry) => entry.isIntersecting)) {
          dispose = mountReed(surface, mode);
          preload.disconnect();
        }
      },
      { rootMargin: Math.ceil(innerHeight * 1.2) + 'px 0px' },
    );
    preload.observe(surface.closest('#contact')!);
    return () => {
      preload.disconnect();
      dispose?.();
    };
  }, []);
  return (
    <section id="contact">
      <div className="zBlock zContactPage">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="zTop">
          <a href="#home" className="zMark" aria-label="Zill home" />
        </div>
        <div className="zInvite">
          <h2>Let’s create.</h2>
          <p>
            Tell us what you’re planning. We’ll put together a free quote with scope, timing and cost.
          </p>
          <a href="/enquire" className="zButton zProject">
            Plan a project ↗
          </a>
        </div>
        <footer>
          <span>© Zill Studios</span>
          <a href="/privacy">Privacy policy</a>
          <a href="#work">Selected work ↑</a>
          <a href="#home">Back to top ↑</a>
        </footer>
      </div>
    </section>
  );
}
