'use client';

import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './analytics.module.css';

const storageKey = 'zill-analytics-v1';
type Choice = 'allow' | 'decline' | null;
type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] };
declare global {
  interface Window {
    clarity?: Clarity;
  }
}

function read(): Choice {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === 'allow' || saved === 'decline' ? saved : null;
  } catch {
    return 'decline';
  }
}

function signal(allowed: boolean) {
  window.clarity?.('consentv2', {
    ad_Storage: 'denied',
    analytics_Storage: allowed ? 'granted' : 'denied',
  });
}

function update(choice: Choice, eligible: boolean) {
  if (choice !== 'allow') {
    if (window.clarity) {
      signal(false);
      window.clarity('stop');
      if (!document.querySelector('dialog.zBrief[open]')) location.reload();
    }
    return;
  }
  if (!eligible || window.clarity) return;
  const queue: Clarity = (...args) => {
    (queue.q ??= []).push(args);
  };
  window.clarity = queue;
  signal(true);
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.clarity.ms/tag/101p3br9g1t';
  document.head.appendChild(tag);
}

export default function Analytics() {
  const path = usePathname();
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [choice, setChoice] = useState<Choice>(null);
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const outside = (event: PointerEvent) => {
      if (!trigger.current?.parentElement?.contains(event.target as Node)) setExpanded(false);
    };
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setExpanded(false);
        trigger.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [expanded]);
  const [prompt, setPrompt] = useState(false);
  const [failed, setFailed] = useState(false);
  const privacy = path === '/privacy';
  const eligible = path === '/' || /^\/(services|work)(\/|$)/.test(path);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setTarget(document.getElementById('analytics-controls'));
      sync();
    });
    const sync = () => {
      const saved = read();
      setChoice(saved);
      update(saved, eligible);
    };
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    const show = () => {
      setPrompt(scrollY < 12);
      if (scrollY >= 12) setExpanded(false);
    };
    const timer = setTimeout(() => {
      if (path !== '/' || read()) return;
      show();
      window.addEventListener('scroll', show, { passive: true });
    }, 4000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('scroll', show);
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', sync);
    };
  }, [path, eligible]);

  function choose(value: Exclude<Choice, null>) {
    try {
      localStorage.setItem(storageKey, value);
      if (value === 'decline') {
        for (const name of ['_clck', '_clsk']) {
          for (const domain of ['', '; Domain=zill.website']) {
            document.cookie = name + '=; Max-Age=0; Path=/' + domain;
          }
        }
      }
      setFailed(false);
      setChoice(value);
      update(value, eligible);
    } catch {
      setFailed(true);
    }
  }

  if (!privacy && (path !== '/' || !prompt || choice)) return null;
  const actions = (
    <>
      <div className={styles.actions}>
        <button aria-pressed={choice === 'decline'} onClick={() => choose('decline')}>
          Decline
        </button>
        <button aria-pressed={choice === 'allow'} onClick={() => choose('allow')}>
          Allow
        </button>
      </div>
      <span role="status">
        {failed
          ? 'Unable to save your preference.'
          : privacy && (choice === 'allow' ? 'Analytics enabled for future visits.' : 'Analytics off.')}
      </span>
    </>
  );
  if (privacy)
    return (
      target &&
      createPortal(
        <aside className={styles.settings} aria-label="Analytics preferences">
          {actions}
        </aside>,
        target,
      )
    );
  return (
    <aside className={styles.prompt} data-open={expanded} aria-label="Analytics preferences">
      <button
        className={styles.trigger}
        ref={trigger}
        aria-expanded={expanded}
        aria-controls="analytics-panel"
        onClick={() => setExpanded(!expanded)}
      >
        Cookie settings
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 8h12M8 2v12" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <div className={styles.fold} inert={!expanded} id="analytics-panel">
        <div className={styles.content}>
          <p>
            Can we use Microsoft Clarity cookies, heatmaps and session recordings to improve this site?
          </p>
          <a href="/privacy#analytics">Privacy policy ↗</a>
          {actions}
        </div>
      </div>
    </aside>
  );
}
