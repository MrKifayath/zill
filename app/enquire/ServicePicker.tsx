'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { serviceNames } from '../zill/services';

const items = [...serviceNames, 'Not sure yet'];

export default function ServicePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const control = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = items.indexOf(value);
  function show() {
    setActive(Math.max(0, selected));
    setOpen(true);
  }
  function choose(index: number) {
    onChange(items[index]);
    setInvalid(false);
    setOpen(false);
    control.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const button = control.current!,
      panel = list.current!;
    const sheet = button.closest('.zSheet')!;
    const editor = button.closest('.zEditor')!;
    function position() {
      const bounds = sheet.getBoundingClientRect();
      const area = editor.getBoundingClientRect();
      const field = button.getBoundingClientRect();
      const min = Math.max(area.top, bounds.top + 16);
      const max = Math.min(area.bottom, bounds.bottom - 16);
      const height = Math.min(panel.scrollHeight + 2, max - min);
      const top = Math.max(min, Math.min(field.bottom + 7, max - height));
      panel.style.top = top - field.top + 'px';
      panel.style.maxHeight = height + 'px';
      panel.style.setProperty('--origin', Math.max(0, Math.min(height, field.bottom - top)) + 'px');
    }
    position();
    window.addEventListener('resize', position);
    sheet.addEventListener('scroll', position);
    return () => {
      window.removeEventListener('resize', position);
      sheet.removeEventListener('scroll', position);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const panel = list.current!,
      option = panel.children[active] as HTMLElement;
    if (option.offsetTop < panel.scrollTop) panel.scrollTop = option.offsetTop - 6;
    else if (option.offsetTop + option.offsetHeight > panel.scrollTop + panel.clientHeight)
      panel.scrollTop = option.offsetTop + option.offsetHeight - panel.clientHeight + 6;
  }, [active, open]);
  return (
    <div className="zNeed">
      <span id={id + '-name'}>What do you need?</span>
      <select
        name="need"
        tabIndex={-1}
        aria-hidden="true"
        required
        value={value}
        onInvalid={(e) => {
          e.preventDefault();
          setInvalid(true);
          control.current?.focus();
        }}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Choose a service</option>
        {items.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <div className="zPick">
        <button
          ref={control}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-required="true"
          aria-invalid={invalid && !value}
          aria-controls={id}
          aria-labelledby={id + '-name'}
          aria-activedescendant={open ? id + '-' + active : undefined}
          onBlur={() => setOpen(false)}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            if (open) setOpen(false);
            else show();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              return;
            }
            if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
              e.preventDefault();
              if (!open) show();
              if (e.key === 'Home' || e.key === 'End') setActive(e.key === 'Home' ? 0 : items.length - 1);
              else if (open)
                setActive((active + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length);
            } else if (open && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              choose(active);
            } else if (!e.ctrlKey && !e.metaKey && /^[a-z]$/i.test(e.key)) {
              const match = items.findIndex((item) => item.toLowerCase().startsWith(e.key.toLowerCase()));
              if (match >= 0) {
                e.preventDefault();
                setOpen(true);
                setActive(match);
              }
            }
          }}
        >
          {value || 'Choose a service'}
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path
              d="m4 7 5 5 5-5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div
          id={id}
          ref={list}
          className="zOptions"
          role="listbox"
          aria-labelledby={id + '-name'}
          inert={!open}
          onMouseDown={(e) => e.preventDefault()}
        >
          {items.map((item, i) => (
            <div
              role="option"
              key={item}
              id={id + '-' + i}
              aria-selected={i === selected}
              data-active={i === active}
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse') setActive(i);
              }}
              onClick={() => choose(i)}
            >
              {item}
              {selected === i && <span aria-hidden="true">✓</span>}
            </div>
          ))}
        </div>
      </div>
      {invalid && !value && <span role="alert">Choose a service or select “Not sure yet”.</span>}
    </div>
  );
}
