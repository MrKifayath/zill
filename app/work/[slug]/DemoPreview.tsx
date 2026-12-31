'use client';

import Image from 'next/image';
import { useRef, useState, type ReactNode } from 'react';
import s from './demo.module.css';

export default function DemoPreview({
  src,
  alt,
  className,
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={'Inspect ' + alt}
        aria-haspopup="dialog"
        onClick={() => {
          setOpened(true);
          dialog.current?.showModal();
        }}
      >
        {children ?? 'Inspect screen ↗'}
      </button>
      <dialog
        ref={dialog}
        data-preview
        className={s.dialog}
        aria-label={alt}
        onClose={() => {
          setOpened(false);
          setZoom(false);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className={s.row}>
          <span>Zill · Demo data</span>
          <button type="button" onClick={() => setZoom(!zoom)}>
            {zoom ? 'Fit screen' : 'Zoom in'}
          </button>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close ×
          </button>
        </div>
        {opened && (
          <div className={s.panel} data-zoom={zoom} tabIndex={0}>
            <Image
              src={src}
              alt={alt}
              unoptimized
              width={1800}
              height={1000}
              draggable={false}
              loading="eager"
            />
          </div>
        )}
      </dialog>
    </>
  );
}
