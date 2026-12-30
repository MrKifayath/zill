'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { clamp } from '../easing';
import DiscoverLens from './DiscoverLens';
import { sequence } from './sequence';
import './process.css';

export const phases = [
  {
    name: 'Discover',
    copy: 'We find out who you want to reach and what sets you apart.',
    art: 'discover',
    alt: 'A pencil study of the ribbed ring and the first website wireframe.',
  },
  {
    name: 'Design',
    copy: 'We test the identity on packaging, in motion and on screen.',
    art: 'design',
    alt: 'A measured drawing of the ring on tracing paper with a ruler and colour samples.',
  },
  {
    name: 'Develop',
    copy: 'We build the site and refine how the brand moves.',
    art: 'develop',
    alt: '',
  },
  {
    name: 'Launch',
    copy: 'We test across devices, go live and stay on for support.',
    art: 'launch',
    alt: 'The finished Studio homepage on a phone and a printed proof beside a yellow glass sample.',
  },
];

const last = phases.length - 1;
const fourStops = (position: number) => Math.max(0, Math.ceil(position * phases.length) - 1);

function sliderKey(
  event: KeyboardEvent,
  value: number,
  max: number,
  step: number,
  select: (n: number) => void,
) {
  const keys: Record<string, number> = {
    ArrowLeft: value - step,
    ArrowRight: value + step,
    ArrowDown: value - step,
    ArrowUp: value + step,
    Home: 0,
    End: max,
    PageDown: value - step,
    PageUp: value + step,
  };
  if (!(event.key in keys) || event.metaKey || event.ctrlKey || event.altKey) return;
  event.preventDefault();
  select(Math.max(0, Math.min(max, keys[event.key])));
}

// Capture horizontal drags outside the track as well. A vertical touch is
// handed to the browser before it can change either value.
function useScrub(update: (position: number, commit: boolean, dragging: boolean) => void) {
  const origin = useRef<{ id: number; x: number; y: number; active: boolean; dragging: boolean } | null>(
    null,
  );
  function sample(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const point = origin.current;
    if (!point || point.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - point.x),
      dy = Math.abs(event.clientY - point.y);
    if (!point.active && dy > dx && dy > 5) {
      origin.current = null;
      return;
    }
    if (!point.active && !commit && dx < 5) return;
    point.active = true;
    point.dragging ||= dx >= 5;
    const rect = event.currentTarget.getBoundingClientRect();
    update(clamp((event.clientX - rect.left) / rect.width), commit, point.dragging);
    if (commit) origin.current = null;
  }
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      origin.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        active: event.pointerType === 'mouse',
        dragging: false,
      };
      if (origin.current.active) sample(event, false);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => sample(e, false),
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => sample(e, true),
    onLostPointerCapture: () => {
      origin.current = null;
    },
  };
}

// Both proofs use the actual hero type and poster. The photographic plate
// contains only blank surfaces so the words remain crisp at every size.
export function LaunchProof() {
  return (
    <div className="proof">
      <Image src="/process/launch.webp" alt={phases[last].alt} fill unoptimized draggable={false} />
      {['print', 'phone'].map((kind) => (
        <div key={kind} className={'proof-' + kind} aria-hidden="true">
          <span>
            We design
            <br />
            and build
            <br />
            brands.
          </span>
          <Image src="/art/torus.png" alt="" width={1020} height={780} unoptimized draggable={false} />
        </div>
      ))}
    </div>
  );
}

export function Comparison() {
  const [split, setSplit] = useState(50);
  const drag = useScrub((x) => setSplit(Math.round(100 * x)));
  return (
    <div
      className="comparison"
      role="slider"
      tabIndex={0}
      aria-label="Compare wireframe and glass"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={split}
      aria-valuetext={split + '% wireframe, ' + (100 - split) + '% glass'}
      onKeyDown={(e) => sliderKey(e, split, 100, 2, setSplit)}
      {...drag}
    >
      <Image src="/process/glass.webp" alt="" fill unoptimized draggable={false} />
      <Image
        src="/process/wire.webp"
        alt=""
        fill
        unoptimized
        draggable={false}
        style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}
      />
      <span className="split-line" style={{ left: split + '%' }} />
    </div>
  );
}

export default function BehindTheBuild() {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const current = useRef(0);

  function show(value: number) {
    if (current.current !== value) {
      current.current = value;
      setIndex(value);
    }
  }
  function select(value: number) {
    const section = root.current!,
      sticky = frame.current!;
    const start = scrollY + section.getBoundingClientRect().top;
    const distance = section.offsetHeight - sticky.offsetHeight;
    show(value);
    window.scrollTo({ top: start + (distance * value) / last, behavior: 'instant' });
  }

  useEffect(() => sequence(root.current!, show), []);

  const scrub = useScrub((x, commit, dragging) => {
    const track = rail.current!;
    if (commit) track.style.removeProperty('--drag');
    else if (dragging) track.style.setProperty('--drag', String(x));
    const target = dragging ? Math.max(0, Math.round(x * phases.length) - 1) : fourStops(x);
    if (commit || target !== current.current) select(target);
  });
  return (
    <section id="process" className="build" ref={root} aria-label="Behind the build">
      <div className="build-frame" ref={frame}>
        <div className="build-scenes" aria-live="polite" aria-atomic="true">
          {phases.map((phase, i) => (
            <article
              key={phase.name}
              className={'build-scene ' + phase.art}
              data-current={index === i}
              inert={index !== i}
              aria-hidden={index !== i}
            >
              <div className="build-art">
                {i === 2 ? (
                  <Comparison />
                ) : i === 3 ? (
                  <LaunchProof />
                ) : (
                  <Image
                    fill
                    unoptimized
                    src={'/process/' + phase.art + '.webp'}
                    alt={phase.alt}
                    draggable={false}
                  />
                )}
              </div>
              <div className="build-meta">
                <span>0{i + 1} &nbsp;/&nbsp; 04</span>Behind the build
              </div>
              <h2>
                <span>{i === 0 ? <DiscoverLens /> : phase.name + '.'}</span>
              </h2>
              <p>
                {phase.copy.split(' ').map((word, n) => (
                  <span key={n}>
                    <span style={{ '--order': n } as React.CSSProperties}>{word}</span>{' '}
                  </span>
                ))}
              </p>
            </article>
          ))}
        </div>
        <div className="build-progress">
          <div className="build-labels" role="group" aria-label="Choose a stage">
            {phases.map(({ name }, i) => (
              <button
                key={name}
                type="button"
                data-label={name}
                aria-current={index === i ? 'step' : undefined}
                aria-pressed={index === i}
                onClick={() => select(i)}
                onKeyDown={(e) =>
                  sliderKey(e, i, last, 1, (n) => {
                    select(n);
                    e.currentTarget
                      .parentElement!.querySelectorAll('button')
                      [n].focus({ preventScroll: true });
                  })
                }
              >
                {name}
              </button>
            ))}
          </div>
          <div
            className="build-track"
            ref={rail}
            role="slider"
            aria-label="Process stage"
            tabIndex={0}
            aria-valuemin={1}
            aria-valuemax={4}
            aria-valuenow={index + 1}
            aria-valuetext={phases[index].name}
            onKeyDown={(e) => sliderKey(e, index, last, 1, select)}
            {...scrub}
            onLostPointerCapture={() => {
              scrub.onLostPointerCapture();
              rail.current?.style.removeProperty('--drag');
            }}
          >
            <span
              style={{
                transform: 'scaleX(var(--drag, var(--travel, ' + (index + 1) / phases.length + ')))',
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
