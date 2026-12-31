'use client';

import Image from 'next/image';
import { useState } from 'react';
import styles from './study.module.css';

const views = [
  ['checker', 'Checkerboard', 'The grid shows where the background becomes transparent.'],
  [
    'matte',
    'Matte',
    'White marks the subjects in the guide mask. KORR refines the edges at render time.',
  ],
];

export default function KorrViewer() {
  const [split, setSplit] = useState(44);
  const [view, choose] = useState(0);
  const [key, name, description] = views[view];
  return (
    <figure className={styles.compare} id="compare">
      <div className={styles.controls}>
        <span>Reference frame &nbsp; / &nbsp; 2049</span>
        <div role="group" aria-label="Right preview">
          {views.map(([id, label], i) => (
            <button
              key={id}
              aria-pressed={view === i}
              onClick={() => {
                choose(i);
                if (split === 100) setSplit(44);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.frame}>
        <Image
          src={'/art/korr-' + key + '.webp'}
          width={1919}
          height={key === 'checker' ? 1034 : 1026}
          unoptimized
          alt={name + ' preview of the figure and chain'}
        />
        <div style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}>
          <Image
            src="/art/korr-selection.webp"
            loading="eager"
            width={1919}
            height={1030}
            unoptimized
            alt="Selection points and yellow overlay on the source frame"
          />
        </div>
        <span aria-hidden="true" style={{ left: split + '%' }}>
          ↔
        </span>
        <input
          type="range"
          min={0}
          max={100}
          aria-label={'Compare selection with ' + name}
          value={split}
          aria-valuetext={split + '% selection, ' + (100 - split) + '% ' + name}
          onChange={(event) => setSplit(event.target.valueAsNumber)}
        />
      </div>
      <figcaption>
        <span>Drag to compare</span>
        <span aria-live="polite">{description}</span>
      </figcaption>
    </figure>
  );
}
