'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { artwork, returnToWork, type Viewer } from '../../galleries';
import s from './studies.module.css';

type Study = {
  view: Exclude<Viewer, 'proof'>;
  project: { slug: string; name: string; category: string; detail: string; status: string };
  frames: string[][];
  next: string;
};

const number = (n: number) => String(n + 1).padStart(2, '0');

export default function Studies({ view, project, frames, next }: Study) {
  const { name, slug, detail, status, category } = project;
  const [current, setCurrent] = useState(0);
  const [split, setSplit] = useState(58);
  const [frame, setFrame] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const count = frames.length;
  const caseLink = (
    <a className={s.read} href={'/work/' + slug + '#study'}>
      Read case study <span>↗</span>
    </a>
  );
  const step = (i: number, offset: number) => (i + count + offset) % count;
  const show = (i: number) => {
    setFrame(i);
    dialog.current?.showModal();
  };
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.altKey || e.ctrlKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      if (
        document.querySelector('.zBrief[open],.zDock[data-open=true]') ||
        e.target instanceof HTMLInputElement
      )
        return;
      const direction = e.key === 'ArrowRight' ? 1 : -1;
      if (dialog.current?.open) setFrame((i) => (i + count + direction) % count);
      else if (view === 'pair') setCurrent((i) => (i + count + direction) % count);
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, view]);

  useEffect(() => {
    if (view !== 'folio') return;
    const plates = document.querySelectorAll<HTMLElement>('[data-frame]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.frame));
      },
      { rootMargin: '-40% 0px -42% 0px' },
    );
    plates.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [view]);

  function plate(i: number, primary: boolean) {
    const [file, label] = frames[i];
    return (
      <button
        type="button"
        key={file}
        className={s.plate}
        data-plate={primary ? '' : undefined}
        aria-label={'Enlarge ' + label}
        onClick={() => show(i)}
      >
        <Image
          src={artwork(file)}
          alt={label}
          unoptimized={primary || slug === 'crumb-and-co' || slug === 'korr'}
          fill
          sizes={
            view === 'atlas' && !primary
              ? '(max-width:680px) 50vw, 28vw'
              : '(max-width:680px) 100vw, 68vw'
          }
          loading={primary || view === 'pair' ? 'eager' : 'lazy'}
          draggable={false}
        />
        <span className={s.expand} aria-hidden="true">
          ↗
        </span>
      </button>
    );
  }

  return (
    <main
      onContextMenu={
        frames[0][2]
          ? (e) => {
              if (e.target instanceof Element && e.target.closest('img,button[data-plate],dialog'))
                e.preventDefault();
            }
          : undefined
      }
      data-viewer={view}
      data-project={slug}
      className={s.study + ' ' + s[view]}
    >
      <div className={s.top}>
        <a data-return href={returnToWork(view, slug)}>
          ← &nbsp; Selected work
        </a>
        <a className="zMark" aria-label="Zill Studios home" href="/#home" />
        <a href={'/work/' + next + '/' + view}>Next project &nbsp; →</a>
      </div>

      {view === 'folio' && (
        <div className={s.sheet}>
          <div className={s.copy}>
            <div>
              <small>
                {category} &nbsp; / &nbsp; {status}
              </small>
              <h1>{name}</h1>
              <p>{detail}</p>
              {caseLink}
            </div>
            <div className={s.chapters} aria-label="Project images">
              {frames.map(([, label], i) => (
                <a key={label} href={'#plate-' + i} aria-current={i === current ? 'location' : undefined}>
                  <small>{number(i)}</small>
                  {label}
                  <span>↓</span>
                </a>
              ))}
            </div>
          </div>
          <div className={s.pages}>
            {frames.map(([file, label], i) => (
              <figure key={file} data-frame={i} id={'plate-' + i}>
                {plate(i, i === 0)}
                <figcaption>
                  <small>Fig. {number(i)}</small> {label}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {view === 'pair' && (
        <>
          <div className={s.pairHead}>
            <h1>{name}</h1>
            <small>
              {category} &nbsp; / &nbsp; {status}
            </small>
            {caseLink}
          </div>
          <div className={s.duo} style={{ '--split': split + '%' } as CSSProperties}>
            {[current, step(current, 1)].map((i, j) => (
              <figure key={j}>
                {plate(i, j === 0)}
                <figcaption>
                  <small>{number(i)}</small> {frames[i][1]}
                </figcaption>
              </figure>
            ))}
            <div className={s.handle} aria-hidden="true">
              ↔
            </div>
            <input
              aria-label="Balance image widths"
              type="range"
              min="22"
              max="78"
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
            />
          </div>
          <div className={s.pairBase}>
            <button
              type="button"
              aria-label="Previous pair"
              onClick={() => setCurrent(step(current, -1))}
            >
              ←
            </button>
            <div aria-live="polite">
              <span>{number(current)}</span> / {number(count - 1)}
            </div>
            <button type="button" aria-label="Next pair" onClick={() => setCurrent(step(current, 1))}>
              →
            </button>
          </div>
        </>
      )}

      {view === 'atlas' && (
        <>
          <div className={s.intro}>
            <div>
              <small>
                {category} &nbsp; / &nbsp; {status}
              </small>
              <h1>
                {name}
                <sup>({number(count - 1)})</sup>
              </h1>
            </div>
            <div>
              <p>{detail}</p>
              {caseLink}
            </div>
          </div>
          <div className={s.grid} data-count={count}>
            {frames.map(([file, label], i) => (
              <figure key={file}>
                {plate(i, i === 0)}
                <figcaption>
                  <small>{number(i)}</small> {label}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}

      <dialog
        ref={dialog}
        className={s.zoom}
        aria-label={name + ' image viewer'}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <button
          type="button"
          className={s.close}
          aria-label="Close image"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <div
          className={s.focus}
          onPointerDown={(e) => {
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
          onPointerUp={(e) => {
            if (start.current !== null && Math.abs(e.clientX - start.current) > 40)
              setFrame(step(frame, Math.sign(start.current - e.clientX)));
            start.current = null;
          }}
        >
          <Image
            key={frame}
            src={artwork(frames[frame][2] || frames[frame][0])}
            unoptimized
            alt={frames[frame][1]}
            fill
            sizes="100vw"
            draggable={false}
          />
        </div>
        <div className={s.focusBar}>
          <button type="button" aria-label="Previous image" onClick={() => setFrame(step(frame, -1))}>
            ←
          </button>
          <div aria-live="polite">
            <small>
              {number(frame)} / {number(count - 1)}
            </small>
            {frames[frame][1]}
          </div>
          <button type="button" aria-label="Next image" onClick={() => setFrame(step(frame, 1))}>
            →
          </button>
        </div>
      </dialog>
    </main>
  );
}
