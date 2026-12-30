'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { movePlane, motionEnabled } from '../sceneMotion';
import { serviceNames } from '../Services';
import Reveal from '../Reveal';

type Brief = { name: string; email: string; need: string; brief: string };

export default function Draft({
  need,
  fromServices,
  compact = false,
}: {
  need: string;
  fromServices: boolean;
  compact?: boolean;
}) {
  const [draft, setDraft] = useState<Brief | null>(null);
  const [status, setStatus] = useState('');
  const plane = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const summary = useRef<HTMLHeadingElement>(null);
  const submit = useRef<HTMLButtonElement>(null);

  function change(next: Brief | null) {
    if (plane.current) origin.current = plane.current.getBoundingClientRect();
    setDraft(next);
    setStatus('');
  }

  useLayoutEffect(() => {
    if (compact) {
      if (draft) summary.current?.focus({ preventScroll: true });
      return;
    }
    if (!origin.current) return;
    const from = origin.current;
    origin.current = null;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (motionEnabled()) movePlane(plane.current!, from, 920);
    (draft ? summary : submit).current?.focus({ preventScroll: true });
  }, [draft, compact]);

  async function copy() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(
        [`From: ${draft.name} <${draft.email}>`, 'Project: ' + draft.need, '', draft.brief].join('\n'),
      );
      setStatus('Copied to clipboard.');
    } catch {
      setStatus('Select the text above to copy it manually.');
    }
  }

  return (
    <div className={compact ? 'zEditor' : 'desk'} data-review={!!draft}>
      {!compact && (
        <>
          <Link className="line desk-back" href={fromServices ? '/#services' : '/#contact'}>
            ← Back
          </Link>
          <div className="plane" ref={plane} aria-hidden="true" />
        </>
      )}
      <form
        className={compact ? 'zCompose' : 'compose'}
        hidden={compact && !!draft}
        inert={!!draft}
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const read = (key: keyof Brief) => String(data.get(key)).trim();
          const brief = event.currentTarget.querySelector('textarea')!;
          if (!brief.value.trim()) {
            brief.value = '';
            brief.reportValidity();
            return;
          }
          change({ name: read('name'), email: read('email'), need: read('need'), brief: read('brief') });
        }}
      >
        {compact ? (
          <h2>Let’s talk.</h2>
        ) : (
          <h1>
            <Reveal>Plan a project.</Reveal>
          </h1>
        )}
        {!compact && (
          <p className="draft-notice">Draft only. Nothing is sent. You can review and copy your brief.</p>
        )}
        <div className={compact ? 'zIdentity' : 'identity'}>
          <label>
            Your name
            <input autoComplete="name" name="name" maxLength={120} required pattern=".*\S.*" />
          </label>
          <label>
            Email address
            <input autoComplete="email" type="email" name="email" maxLength={254} required />
          </label>
        </div>
        <label>
          What do you need?
          <select name="need" required defaultValue={need}>
            <option value="" disabled>
              Choose a service
            </option>
            {need && !serviceNames.includes(need) && need !== 'Not sure yet' && <option>{need}</option>}
            {serviceNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
            <option>Not sure yet</option>
          </select>
        </label>
        <label>
          Tell us about your project
          <textarea
            rows={3}
            name="brief"
            placeholder="What are you making, who is it for and when do you need it?"
            maxLength={5000}
            required
          />
        </label>
        <div className="draft-actions">
          {compact && <span>Local draft only. Review and copy your brief.</span>}
          <button className="pill" ref={submit} type="submit">
            Review draft{' '}
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </form>
      {draft && (
        <section
          className={compact ? 'zSummary' : 'summary'}
          aria-labelledby={compact ? 'brief-title' : 'draft-title'}
        >
          <h2 id={compact ? 'brief-title' : 'draft-title'} ref={summary} tabIndex={-1}>
            {compact ? 'Your draft.' : <Reveal>Your draft.</Reveal>}
          </h2>
          <div className="letter">
            <h3>{draft.need}</h3>
            <p>
              {draft.name} · {draft.email}
            </p>
            <p>{draft.brief}</p>
          </div>
          <div className="draft-actions">
            <button className="pill" type="button" onClick={copy}>
              Copy enquiry
            </button>
            <button type="button" className="line" onClick={() => change(null)}>
              Edit draft
            </button>
          </div>
          <p role="status">{status || 'Draft only. Nothing is sent.'}</p>
        </section>
      )}
    </div>
  );
}
