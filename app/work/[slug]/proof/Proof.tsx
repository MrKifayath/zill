'use client';

import Image from 'next/image';
import DemoPreview from '../DemoPreview';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { motionPreference } from '../../../motionPreference';
import styles from './proof.module.css';
import { artwork, returnToWork } from '../../galleries';

type Project = { slug: string; name: string; status: string; category: string; detail: string };

export default function Proof({
  project,
  frames,
  next,
  launch,
  visit,
  children,
}: {
  project: Project;
  frames: string[][];
  next: string;
  launch: ReactNode;
  visit: ReactNode;
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  // Retain each frame after its first request so a swipe can crossfade
  // over the old frame and revisiting it never shows an empty stage.
  const [loaded, setLoaded] = useState<number[]>([]);
  const [lastFrame, setLastFrame] = useState(0);
  const visible = loaded.includes(index) ? index : lastFrame;
  if (visible !== lastFrame) setLastFrame(visible);
  const [info, setInfo] = useState(false);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const count = frames.length;
  const finance = !!frames[0][2];
  const framed = finance || visible > 0;
  const screen = framed ? frames[visible][2] || frames[visible][0] : undefined;
  const mobileScreen = (file: string) =>
    /^crumb\/(window|counter|planner)\.webp$/.test(file)
      ? artwork(file.replace('.webp', '-phone.webp'))
      : undefined;
  const base = useRef<HTMLDivElement>(null);
  const chapter = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const folio = useRef<HTMLDivElement>(null);
  const preview = usePathname().endsWith('/proof');
  const workLink = preview ? returnToWork('proof', project.slug) : '/?pick=' + project.slug + '#work';
  const studyLink = '/work/' + project.slug + '#study';
  const sections: Record<string, string[][]> = {
    'crumb-and-co': [
      ['brief', 'The brief'],
      ['identity', 'Logo & identity'],
      ['palette', 'Colour & typography'],
      ['packaging', 'Packaging'],
      ['website', 'Website'],
    ],
    'spin-cycle': [
      ['identity', 'Logo & identity'],
      ['palette', 'Colour palette'],
      ['brief', 'Embroidery & booking'],
    ],
    'casa-sole': [
      ['identity', 'Visual identity'],
      ['palette', 'Colour palette'],
      ['brief', 'Spatial design'],
      ['homes', 'Four residences'],
    ],
    'forma-75': [
      ['identity', 'Product identity'],
      ['palette', 'Colour palette'],
      ['film', 'Product film'],
      ['finishes', 'Compare finishes'],
    ],
    'closexpay-invoicing': [
      ['brief', 'Merchant brief'],
      ['delivery', 'Recurring invoices'],
      ['engineering', 'Tax & delivery'],
    ],
    'finmatrix-dashboard': [
      ['brief', 'Merchant overview'],
      ['delivery', 'Transactions'],
      ['engineering', 'Platform & access'],
    ],
    'closexpay-dashboard': [
      ['brief', 'Gateway overview'],
      ['delivery', 'Payment links'],
      ['engineering', 'Wallet & payouts'],
    ],
    korr: [
      ['identity', 'Wordmark & interface'],
      ['palette', 'Colour palette'],
      ['brief', 'Development'],
      ['compare', 'Compare views'],
    ],
  };
  useEffect(() => {
    const track = chapter.current!,
      page = stage.current!,
      details = folio.current!;
    const mode = motionPreference();
    let frame = 0,
      last = -1;
    // Reserve the actual height of wrapping titles, captions and controls.
    const measure = new ResizeObserver(([entry]) => {
      page.style.setProperty('--controls-height', entry.contentRect.height + 'px');
    });
    if (framed && base.current) measure.observe(base.current);
    const tools = page.querySelectorAll<HTMLElement>('[data-tools]');
    function draw() {
      frame = 0;
      const range = track.offsetHeight - page.offsetHeight;
      const clamp = (n: number) => Math.max(0, Math.min(1, n));
      const p = clamp(-track.getBoundingClientRect().top / Math.max(1, range));
      const amount = mode.matches ? Number(p >= 0.5) : p * p * (3 - 2 * p);
      if (amount === last) return;
      last = amount;
      page.style.setProperty('--open', String(amount));
      page.style.setProperty('--exit', String(clamp(1 - amount * 3.3)));
      page.style.setProperty('--enter', String(clamp((amount - 0.62) / 0.38)));
      details.inert = amount < 0.6;
      for (const el of tools) el.inert = amount > 0.27;
      if (amount > 0.27) setInfo(false);
    }
    function update() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    draw();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    mode.addEventListener('change', update);
    return () => {
      measure.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      mode.removeEventListener('change', update);
    };
  }, [framed]);
  function openStudy(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setInfo(false);
    if (location.hash !== '#study') history.pushState(null, '', '#study');
    document
      .getElementById('study')
      ?.scrollIntoView({ behavior: motionPreference().matches ? 'instant' : 'smooth' });
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (
        stage.current?.querySelector('[data-tools]')?.hasAttribute('inert') ||
        document.querySelector('dialog[open], .zDock[data-open="true"]') ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if (e.key === 'Escape') setInfo(false);
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]'))
        return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((i) => (i + count + (e.key === 'ArrowRight' ? 1 : -1)) % count);
      }
    }
    function outside(e: PointerEvent) {
      if (!panel.current?.contains(e.target as Node)) setInfo(false);
    }
    window.addEventListener('keydown', keyboard);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', keyboard);
      document.removeEventListener('pointerdown', outside);
    };
  }, [count]);
  return (
    <main
      data-viewer="proof"
      data-project={project.slug}
      onContextMenu={
        finance
          ? (event) => {
              if (
                event.target instanceof Element &&
                event.target.closest('img, [data-framed] picture, [data-framed] [data-current]')
              )
                event.preventDefault();
            }
          : undefined
      }
      aria-label={project.name + ' project gallery'}
      aria-busy={!loaded.includes(index)}
    >
      <div className={styles.track} ref={chapter} id="gallery">
        <div id="study" className={styles.anchor} />
        <div
          className={styles.proof}
          ref={stage}
          data-framed={framed ? (finance ? 'finance' : 'detail') : undefined}
        >
          <div
            className={styles.art}
            data-plate={finance ? '' : undefined}
            onPointerDown={(e) => {
              if (!e.isPrimary) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              gesture.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerCancel={() => {
              gesture.current = null;
            }}
            onPointerUp={(e) => {
              if (!gesture.current || !e.isPrimary) return;
              const dx = e.clientX - gesture.current.x,
                dy = e.clientY - gesture.current.y;
              gesture.current = null;
              if (Math.abs(dx) > Math.max(36, Math.abs(dy)))
                setIndex((i) => (i + count - Math.sign(dx)) % count);
            }}
          >
            {frames.map(([file, label, full], i) => (
              <div
                key={file}
                data-current={visible === i}
                data-plate={!finance && i === 0 ? '' : undefined}
                aria-hidden={visible !== i}
              >
                {(index === i || loaded.includes(i)) && (
                  <picture>
                    {mobileScreen(file) && (
                      <source
                        media="(max-width: 720px) and (orientation: portrait)"
                        srcSet={mobileScreen(file)}
                      />
                    )}
                    <Image
                      src={artwork(full || file)}
                      unoptimized
                      alt={label}
                      fill
                      draggable={false}
                      loading="eager"
                      fetchPriority="high"
                      onLoad={() => setLoaded((list) => (list.includes(i) ? list : [...list, i]))}
                    />
                  </picture>
                )}
              </div>
            ))}
          </div>
          <div className={styles.head} data-tools>
            <a data-return href={workLink}>
              ← &nbsp; Selected work
            </a>
            <a href="/#home" className="zMark" aria-label="Zill Studios home" />
            <div ref={panel} className={styles.info} data-open={info}>
              <button
                type="button"
                aria-expanded={info}
                aria-controls="project-info"
                onClick={() => setInfo(!info)}
              >
                Project info <span>+</span>
              </button>
              <div id="project-info" inert={!info}>
                <small>{project.status}</small>
                <p>{project.detail}</p>
                <a href={studyLink} onClick={openStudy}>
                  Read case study ↓
                </a>
              </div>
            </div>
          </div>
          <div className={styles.base} ref={base} data-tools>
            {screen && finance && (
              <DemoPreview src={artwork(screen)} alt={frames[visible][1]} className={styles.fullSize} />
            )}
            {screen && !finance && (
              <a
                className={styles.fullSize}
                href={artwork(screen)}
                onClick={(event) => {
                  const img = stage.current?.querySelector<HTMLImageElement>('[data-current=true] img');
                  if (img?.currentSrc) event.currentTarget.href = img.currentSrc;
                }}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={'Open ' + frames[visible][1] + ' at full size in a new tab'}
              >
                Open full size ↗
              </a>
            )}
            <div className={styles.title}>
              <div>
                <small>
                  {project.category}
                  {finance ? ' · Demo data' : ''}
                </small>
                <h1>{project.name}</h1>
              </div>
              <a href={studyLink} onClick={openStudy} data-read>
                Case study <span>↓</span>
              </a>
            </div>
            <div className={styles.tools}>
              <div className={styles.caption} aria-live="polite" aria-atomic="true">
                <small>
                  0{index + 1} / 0{count}
                </small>
                <span key={index}>{frames[index][1]}</span>
              </div>
              <div className={styles.strip}>
                {frames.map(([file, label], i) => (
                  <button
                    key={file}
                    type="button"
                    aria-label={'Show ' + label}
                    aria-pressed={i === index}
                    onClick={() => setIndex(i)}
                  >
                    <Image src={artwork(file)} alt="" fill sizes="60px" draggable={false} />
                  </button>
                ))}
              </div>
              <div className={styles.arrows}>
                {visit}
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => setIndex((index + count - 1) % count)}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setIndex((index + 1) % count)}
                >
                  →
                </button>
              </div>
            </div>
          </div>
          <div ref={folio} className={styles.folio} aria-label="Case study contents">
            <div className={styles.bar}>
              <a href="#gallery">← &nbsp; Gallery</a>
              <a href="/#home" className="zMark" aria-label="Zill Studios home" />
              <a href={'/work/' + next + (preview ? '/proof' : '')}>Next project &nbsp; →</a>
            </div>
            <div className={styles.index}>
              <div>
                <small>
                  {project.category} &nbsp; / &nbsp; {project.status}
                </small>
                <h2>{project.name}</h2>
                <p>{project.detail}</p>
                {launch}
              </div>
              <nav aria-label="Case study chapters">
                {sections[project.slug]?.map(([id, label], i) => (
                  <a key={id} href={'#' + id}>
                    <small>0{i + 1}</small>
                    {label}
                    <span>↓</span>
                  </a>
                ))}
              </nav>
            </div>
            <div className={styles.note}>
              <small>Fig. 0{visible + 1}</small>
              {frames[visible][1]}
            </div>
          </div>
        </div>
      </div>
      {children}
    </main>
  );
}
