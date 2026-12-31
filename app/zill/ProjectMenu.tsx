'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Draft from '../enquire/Draft';
import { motionPreference } from '../motionPreference';

export default function ProjectMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const [source, setSource] = useState<HTMLAnchorElement | null>(null);
  const [need, setNeed] = useState('');
  const [draftId, setDraftId] = useState(0);
  const ink = useRef<HTMLSpanElement>(null);
  const reverse = useRef<(() => void) | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    function open(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.button !== 0
      )
        return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a.zProject');
      if (!link) return;
      event.preventDefault();
      const service = new URL(link.href).searchParams.get('need');
      const panel = dialog.current!;
      const sent = panel.querySelector('.enquirySent');
      if (sent) setDraftId((id) => id + 1);
      const filled = Array.from(panel.querySelectorAll<HTMLInputElement>('input,textarea')).some(
        (field) => field.value.length,
      );
      if (sent || service || !filled) {
        setNeed(service || '');
      }
      setSource(link);
    }
    document.addEventListener('click', open);
    return () => document.removeEventListener('click', open);
  }, []);

  useLayoutEffect(() => {
    if (!source) return;
    const el = dialog.current!,
      panel = sheet.current!;
    const from = source.getBoundingClientRect();
    const style = getComputedStyle(source);
    const underline = parseFloat(style.borderBottomWidth) > 0;
    const color = underline ? style.borderBottomColor : style.backgroundColor;
    const quiet = motionPreference().matches;
    el.querySelector<HTMLButtonElement>('.zSummary:not([inert]) [data-edit]')?.click();
    el.dataset.phase = 'opening';
    el.showModal();
    panel.scrollTop = 0;

    // Move only the silhouette. Keep the original typography in place
    // until its underline takes over, then uncover the form at full size.
    const duration = quiet ? 0 : 1030;
    const timing: KeyframeAnimationOptions = { duration, fill: 'both' };
    function outline() {
      const to = panel.getBoundingClientRect();
      const rect = (x: number, y: number, w: number, h: number) =>
        `inset(${y}px ${el.clientWidth - x - w}px ${el.clientHeight - y - h}px ${x}px round 26px)`;
      const initial = rect(from.left, from.top, from.width, from.height);
      const line = (h: number) => rect(from.left, from.bottom - h, from.width, h);
      const full = rect(to.left, to.top, to.width, to.height);
      const barHeight = underline ? 42 : from.height;
      const y = underline ? from.bottom - barHeight : from.top;
      const inkColor = '#0a0f18';
      return [
        {
          clipPath: underline ? line(1) : initial,
          opacity: underline ? 1 : 0,
          backgroundColor: color,
          offset: 0,
          easing: 'cubic-bezier(.52,0,.8,.42)',
        },
        {
          clipPath: underline ? line(5) : initial,
          opacity: underline ? 1 : 0.62,
          backgroundColor: color,
          offset: 0.09,
          easing: 'cubic-bezier(.24,.11,.18,1)',
        },
        {
          clipPath: rect(
            from.left - (underline ? 12 : 0),
            y,
            from.width + (underline ? 24 : 0),
            barHeight,
          ),
          opacity: 1,
          backgroundColor: inkColor,
          offset: 0.26,
          easing: 'cubic-bezier(.38,0,.16,1)',
        },
        {
          clipPath: rect(to.left, y, to.width, barHeight),
          backgroundColor: inkColor,
          offset: 0.54,
          easing: 'cubic-bezier(.53,.015,.13,1)',
        },
        { clipPath: full, backgroundColor: inkColor, offset: 1 },
      ];
    }
    const motion = ink.current!.animate(outline(), timing);
    const label = source.animate(
      [
        { opacity: 1, offset: underline ? 0 : 0.1 },
        { opacity: 0, offset: underline ? 0.18 : 0.25 },
        { opacity: 0, offset: 1 },
      ],
      timing,
    );
    function dismiss() {
      el.close();
      if (el.querySelector('.enquirySent')) {
        setDraftId((id) => id + 1);
        setNeed('');
      }
      closing.current = false;
      setSource(null);
      source?.focus({ preventScroll: true });
    }
    motion.onfinish = () => {
      if (closing.current) return dismiss();
      el.dataset.phase = 'open';
      panel.focus({ preventScroll: true });
    };
    reverse.current = () => {
      if (closing.current) return;
      closing.current = true;
      if (quiet || motionPreference().matches || motion.currentTime === 0) return dismiss();
      // The review step and a resized keyboard can change the sheet's height.
      if (el.dataset.phase === 'open' && motion.effect instanceof KeyframeEffect)
        motion.effect.setKeyframes(outline());
      el.dataset.phase = 'closing';
      for (const anim of [motion, label]) {
        anim.playbackRate = -1.5;
        anim.play();
      }
    };
    return () => {
      reverse.current = null;
      motion.cancel();
      label.cancel();
      if (el.open) el.close();
    };
  }, [source]);

  function close() {
    reverse.current?.();
  }

  return (
    <dialog
      data-clarity-mask="true" className="zBrief"
      ref={dialog}
      aria-label="Plan a project"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <span className="zInk" aria-hidden="true" ref={ink} />
      <section className="zSheet" ref={sheet} tabIndex={-1}>
        <div className="zBriefHead">
          <span className="zMark" aria-label="Zill" />
          <button type="button" aria-label="Close enquiry" onClick={close}>
            ×
          </button>
        </div>
        <Draft key={draftId} compact onClose={close} need={need} onNeed={setNeed} fromServices={!!need} />
      </section>
    </dialog>
  );
}
