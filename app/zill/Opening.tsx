'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import projects from '../../projects.json';
import { dimensions, workSnap } from './workMotion';
import { motionPreference } from '../motionPreference';
import { blueHour, Follower, lift, mountIntro } from './intro';
import { clamp, ease, surface } from './optics';

const selection = [
  ['casa-sole', 'casa-entrance'],
  ['crumb-and-co', 'crumb/coffee-and-bakes'],
  ['spin-cycle', 'spin-cycle/jacket'],
  ['korr', 'korr-matte'],
  ['forma-75', 'forma-lavender-dial'],
].map(([slug, cover]) => ({
  ...projects.find((p) => p.slug === slug)!,
  image: '/art/' + cover + '.webp',
}));

const wrap = (n: number) => ((n % selection.length) + selection.length) % selection.length;

export default function Opening() {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const chosen = selection[index];
  const path = '/work/' + chosen.slug;

  useEffect(() => {
    const mode = motionPreference();
    const container = root.current!;
    const find = (s: string) => container.querySelector<HTMLElement>(s)!;
    const hero = find('.zHero'),
      work = find('#work'),
      rail = find('.zRail');
    const tiles = Array.from(rail.querySelectorAll<HTMLAnchorElement>('[data-slot]'));
    const events = new AbortController(),
      { signal } = events;
    let frame = 0,
      last = performance.now();
    let phase = 0,
      desired = 0,
      over = 0,
      hover = 0,
      hot = 0,
      selected = 0;
    let drag: { id: number; x: number; y: number; origin: number; moved: boolean } | undefined;
    let moved = false;
    function request() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const scrollPosition = new Follower(0, 32);
    let initialized = false,
      trackingScroll = false;
    const snap = workSnap(mode, signal, request);
    const services = document.getElementById('services')!;
    const studio = document.getElementById('studio')!;
    const renderIntro = mountIntro(hero, mode, signal, request);
    const lens = surface(
      rail.querySelector('canvas')!,
      'gallery',
      selection.map((p) => p.image),
      signal,
      request,
    );

    function update(now: number) {
      frame = 0;
      const dt = Math.min(0.08, Math.max(0.001, (now - last) / 1000));
      last = now;
      const end = work.getBoundingClientRect().top;
      const progress = clamp(1 - end / work.offsetTop);
      // Filter coarse wheel steps and keep native scrolling and restored positions.
      const target = mode.matches ? 1 : progress;
      if (!initialized || mode.matches || end < -rail.offsetHeight * 0.12) scrollPosition.reset(target);
      initialized = true;
      const v = clamp(scrollPosition.advance(target, trackingScroll ? dt : Math.min(dt, 1 / 60)));
      trackingScroll = scrollPosition.value !== target;
      if (trackingScroll) request();
      const k = 1 - Math.exp(-dt * 8);
      hero.inert = !mode.matches && v > 0.23;
      work.inert = v < 0.89 || end <= -rail.offsetHeight;
      const width = rail.offsetWidth,
        height = rail.offsetHeight;
      const aspect = width / height;
      const front = blueHour(v);
      snap(
        now,
        front,
        aspect,
        work.offsetTop,
        services.getBoundingClientRect().top + scrollY,
        studio.getBoundingClientRect().top + scrollY,
      );
      const exit = mode.matches ? 1 : clamp(-end / height);
      services.style.setProperty('--reveal', String(exit));
      rail.style.setProperty('--dusk', String(mode.matches ? 0 : ease(exit / 0.82)));
      renderIntro(now, mode.matches ? 0 : v, mode.matches ? end > 0 : front < 0.84, front);
      rail.style.visibility = end < -height || front < 0.035 ? 'hidden' : 'visible';
      rail.style.transform = mode.matches
        ? 'none'
        : 'translateY(' + Math.round(end > 0 ? -end : Math.min(height, -end) * 0.84) + 'px)';
      rail.style.setProperty('--controls', v >= 0.89 && end > -height ? 'visible' : 'hidden');
      rail.style.setProperty('--control-opacity', String(ease((v - 0.89) / 0.11)));
      if (end < -height || front < 0.035) return;
      rail.style.setProperty('--intro', String(lift((v - 0.65) / 0.29)));
      rail.style.setProperty('--arrive', String(lift((v - 0.73) / 0.27)));
      rail.style.setProperty('--crest', 119 - 174 * front + '%');
      const { pitch, card, angle, axis } = dimensions(width, height);
      phase += (desired - phase) * (mode.matches ? 1 : 1 - Math.exp(-dt * (drag ? 46 : 8.4)));
      if (Math.abs(desired - phase) < 0.0006) phase = desired;
      const nearest = Math.round(phase);
      if (selected !== wrap(nearest)) {
        selected = wrap(nearest);
        setIndex(selected);
      }
      hot += (hover - hot) * k;
      for (let j = -2; j <= 2; j++) {
        const order = nearest + j,
          d = order - phase,
          u = d * angle;
        const tile = tiles[wrap(order)];
        const cx = width * 0.5 + (Math.sin(u) * pitch) / angle,
          cy = height * axis + ((1 - Math.cos(u)) * pitch) / angle;
        const size = card * (1 + 0.132 * (1 - ease(Math.abs(d) / 0.93)));
        Object.assign(tile.style, {
          width: size + 'px',
          height: size * 1.288 + 'px',
          transform:
            'translate3d(' + (cx - size / 2) + 'px,' + (cy - 0.644 * size) + 'px,0) rotate(' + u + 'rad)',
        });
        tile.dataset.order = String(order);
      }
      lens({
        front,
        phase,
        pitch,
        card,
        rail: axis,
        angle,
        entry: v,
        pulse: Math.min(1, Math.abs(phase - desired) * 1.72),
        hot,
        over,
        motion: mode.matches ? 0 : 1,
      });
      if (phase !== desired || Math.abs(hover - hot) > 0.002) request();
    }
    function step(delta: number) {
      desired = Math.round(desired) + delta;
      hover = 0;
      request();
    }
    rail.addEventListener(
      'pointerdown',
      (e) => {
        moved = false;
        if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button,a:not([data-slot])'))
          return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: phase, moved: false };
      },
      { signal },
    );
    rail.addEventListener(
      'pointermove',
      (e) => {
        if (!drag) {
          const tile = (e.target as Element).closest<HTMLElement>('[data-slot]');
          hover = tile && e.pointerType === 'mouse' ? 1 : 0;
          if (tile) over = Number(tile.dataset.order);
          request();
          return;
        }
        if (drag.id !== e.pointerId) return;
        const dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) < 6) return;
        if (!drag.moved && Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
          drag = undefined;
          return;
        }
        if (!drag.moved) rail.setPointerCapture(e.pointerId);
        moved = drag.moved = true;
        desired = drag.origin - dx / dimensions(rail.offsetWidth, rail.offsetHeight).pitch;
        hover = 0;
        request();
      },
      { signal },
    );
    function release() {
      if (drag?.moved) step(0);
      drag = undefined;
      request();
    }
    for (const event of ['pointerup', 'pointercancel', 'blur'])
      window.addEventListener(event, release, { signal });
    rail.addEventListener(
      'pointerleave',
      () => {
        hover = 0;
        request();
      },
      { signal },
    );
    rail.addEventListener(
      'click',
      (e) => {
        if (moved && e.detail) {
          moved = false;
          e.preventDefault();
          return;
        }
        const b = (e.target as Element).closest<HTMLElement>('[data-step],[data-slot]');
        if (!b) return;
        if (b.dataset.step) step(Number(b.dataset.step));
        if (b.dataset.slot && Number(b.dataset.slot) !== selected && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          desired = Number(b.dataset.order);
          step(0);
        }
      },
      { signal },
    );
    let lastWheel = -1000;
    rail.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || Math.abs(e.deltaX) < Math.max(6, 1.4 * Math.abs(e.deltaY))) return;
        e.preventDefault();
        const time = performance.now();
        if (time - lastWheel > 145) step(Math.sign(e.deltaX));
        lastWheel = time;
      },
      { passive: false, signal },
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (
          e.altKey ||
          e.metaKey ||
          e.ctrlKey ||
          work.inert ||
          document.querySelector('.zBrief[open]') ||
          Math.abs(work.getBoundingClientRect().top) > innerHeight * 0.4
        )
          return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 1 : -1);
          if (tiles.includes(document.activeElement as HTMLAnchorElement))
            tiles[wrap(desired)].focus({ preventScroll: true });
        }
      },
      { signal },
    );
    window.addEventListener('scroll', request, { passive: true, signal });
    window.addEventListener('resize', request, { signal });
    mode.addEventListener('change', request, { signal });
    request();
    return () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={root} className="zOpening">
      <link rel="preload" as="image" href="/zill/field.png" fetchPriority="high" />
      <link rel="preload" as="fetch" href="/zill/seam.glsl" crossOrigin="anonymous" />
      <div id="home">
        <section className="zHero" aria-label="Zill Studios">
          <canvas aria-hidden="true" />
          <span className="zMark" aria-hidden="true" />
          <h1>
            {['Independent design', '& development studio'].map((phrase, line) => (
              <Fragment key={phrase}>
                {line > 0 && ' '}
                <span className="zPhrase">
                  {phrase.split(' ').map((word, i) => (
                    <span key={word}>
                      {i > 0 && ' '}
                      <span className="zMask">
                        <span className="zWord">{word}</span>
                      </span>
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </h1>
          <div className="zBase">
            <a href="#work">
              ↓<span> &nbsp; Selected work</span>
            </a>
            <button className="zHold">Hold to focus</button>
          </div>
        </section>
      </div>
      <section id="work" aria-label="Selected work" aria-roledescription="carousel">
        <div className="zRail">
          <canvas aria-hidden="true" />
          <div className="zRailTop">
            <h2>Selected work</h2>
            <a href="/work">All projects (0{projects.length}) ↗</a>
          </div>
          <div className="zTiles">
            {selection.map((item, i) => (
              <a
                data-slot={i}
                key={item.slug}
                href={'/work/' + item.slug}
                draggable={false}
                aria-label={(index === i ? 'View ' : 'Select ') + item.name}
                aria-current={i === index}
                style={{ backgroundImage: 'url(' + item.image + ')' }}
              />
            ))}
          </div>
          <div className="zCaption">
            <div aria-live="polite" aria-atomic="true">
              <div className="zCounter">
                <small>0{index + 1} / 05</small>
                <i>
                  <span style={{ transform: 'translateX(' + index * 100 + '%)' }} />
                </i>
                {chosen.category}
              </div>
              <a key={path} className="zTitle" href={path}>
                {chosen.name}
              </a>
            </div>
            <div className="zControls">
              <a href={path}>View project ↗</a>
              <button data-step="-1" aria-label="Previous project">
                ←
              </button>
              <button data-step="1" aria-label="Next project">
                →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
