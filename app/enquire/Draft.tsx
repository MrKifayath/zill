'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { movePlane, motionEnabled } from '../sceneMotion';
import { serviceNames } from '../zill/services';
import Reveal from '../Reveal';
import ServicePicker from './ServicePicker';

type Brief = { name: string; email: string; need: string; brief: string };
const enabled = process.env.NEXT_PUBLIC_CONTACT_ENABLED === 'true';

export default function Draft({
  need,
  fromServices,
  compact = false,
  onNeed,
  onClose,
}: {
  need: string;
  fromServices: boolean;
  compact?: boolean;
  onClose?: () => void;
  onNeed?: (value: string) => void;
}) {
  const privacy = !compact && need === 'Privacy request';
  const [draft, setDraft] = useState<Brief | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [status, setStatus] = useState('');
  const [delivery, setDelivery] = useState<'ready' | 'pending' | 'accepted' | 'failed'>('ready');
  const company = useRef<HTMLInputElement>(null);

  async function send() {
    if (!draft || delivery === 'pending' || delivery === 'accepted') return;
    setDelivery('pending');
    setStatus('Sending…');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, company: company.current?.value }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok || !(await response.json()).ok) throw Error();
    } catch {
      setDelivery('failed');
      setStatus('We couldn’t confirm delivery. Retry or copy your draft.');
      return;
    }
    const review = summary.current?.parentElement;
    if (review?.getClientRects().length && !document.documentElement.hasAttribute('data-reduced-motion')) {
      const exit = review.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }],
        { duration: 210, easing: 'cubic-bezier(.45,0,.8,.45)', fill: 'forwards' },
      );
      await exit.finished.catch(() => {});
      exit.cancel();
    }
    setDelivery('accepted');
    setStatus('');
  }
  const plane = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const summary = useRef<HTMLHeadingElement>(null);
  const submit = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (delivery !== 'accepted') return;
    const sheet = summary.current?.closest('.zSheet');
    if (sheet) sheet.scrollTop = 0;
    summary.current?.focus({ preventScroll: true });
  }, [delivery]);

  function change(next: Brief | null) {
    setDelivery('ready');
    if (plane.current) origin.current = plane.current.getBoundingClientRect();
    if (next || !compact) setDraft(next);
    setReviewing(!!next);
    setStatus('');
  }

  useLayoutEffect(() => {
    if (compact) {
      if (draft) {
        const sheet = submit.current?.closest('.zSheet');
        if (sheet) sheet.scrollTop = reviewing ? 0 : sheet.scrollHeight;
        if (reviewing) {
          const letter = summary.current?.nextElementSibling;
          letter?.scrollTo(0, 0);
        }
        (reviewing ? summary : submit).current?.focus({ preventScroll: true });
      }
      return;
    }
    if (!origin.current) return;
    const from = origin.current;
    origin.current = null;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (motionEnabled()) movePlane(plane.current!, from, 920);
    (draft ? summary : submit).current?.focus({ preventScroll: true });
  }, [draft, compact, reviewing]);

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
    <div data-clarity-mask="true" className={compact ? 'zEditor' : 'desk'} data-review={reviewing}>
      {!compact && (
        <>
          <Link
            className="line desk-back"
            href={privacy ? '/privacy' : fromServices ? '/#services' : '/#contact'}
          >
            ← Back
          </Link>
          <div className="plane" ref={plane} aria-hidden="true" />
        </>
      )}
      <form
        className={compact ? 'zCompose' : 'compose'}
        inert={reviewing}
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
          <h2>Let’s create.</h2>
        ) : (
          <h1>
            <Reveal>{privacy ? 'Privacy request.' : 'Plan a project.'}</Reveal>
          </h1>
        )}
        {enabled && <input type="hidden" ref={company} name="company" autoComplete="off" />}
        {!compact && !enabled && (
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
        {compact && onNeed ? (
          <ServicePicker value={need} onChange={onNeed} />
        ) : (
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
        )}
        <label>
          {privacy ? 'How can we help with your information?' : 'Tell us about your project'}
          <textarea
            rows={3}
            name="brief"
            placeholder={
              privacy
                ? 'Describe your request without including sensitive details.'
                : 'What are you making, who is it for and when do you need it?'
            }
            maxLength={5000}
            required
          />
        </label>
        <div className="draft-actions">
          <span>
            {compact && !enabled && 'Local draft only. '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className="draft-privacy">
              Privacy policy ↗
            </a>
          </span>
          <button className="pill" ref={submit} type="submit">
            Review draft{' '}
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </form>
      {(draft || compact) && (
        <section
          className={compact ? 'zSummary' : 'summary'}
          inert={!reviewing}
          aria-labelledby={compact ? 'brief-title' : 'draft-title'}
        >
          {delivery === 'accepted' ? (
            <div className="enquirySent">
              <svg aria-hidden="true" width="68" height="68" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="32" fill="#c6e4f8" />
                <path
                  d="M18 32l9 9 19-20"
                  fill="none"
                  stroke="#071d37"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                />
              </svg>
              <h2 id={compact ? 'brief-title' : 'draft-title'} ref={summary} tabIndex={-1}>
                Enquiry sent.
              </h2>
              <p>
                Thanks for reaching out. We’ll reply to <strong>{draft?.email}</strong>.
              </p>
              {onClose ? (
                <button type="button" className="pill" onClick={onClose}>
                  Done
                </button>
              ) : (
                <Link href="/" className="pill">
                  Back home
                </Link>
              )}
            </div>
          ) : (
            <>
              <h2 id={compact ? 'brief-title' : 'draft-title'} ref={summary} tabIndex={-1}>
                {compact ? 'Your draft.' : <Reveal>Your draft.</Reveal>}
              </h2>
              <div className="letter">
                <h3>{draft?.need}</h3>
                <p>
                  {draft?.name} · {draft?.email}
                </p>
                <p>{draft?.brief}</p>
              </div>
              <div className="draft-actions">
                {enabled ? (
                  <button type="button" className="pill" onClick={send} disabled={delivery === 'pending'}>
                    {delivery === 'pending'
                      ? 'Sending…'
                      : delivery === 'failed'
                        ? 'Retry'
                        : 'Send enquiry'}
                  </button>
                ) : (
                  <button className="pill" type="button" onClick={copy}>
                    Copy enquiry
                  </button>
                )}
                {delivery === 'failed' && (
                  <button type="button" className="line" onClick={copy}>
                    Copy
                  </button>
                )}
                <button
                  type="button"
                  className="line"
                  data-edit
                  disabled={delivery === 'pending'}
                  onClick={() => change(null)}
                >
                  Edit draft
                </button>
              </div>
              <p role="status">
                {status ||
                  (enabled
                    ? 'Send your details to Zill Studios via Resend for a reply.'
                    : 'Draft only. Nothing is sent.')}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
