'use client';

import Image from 'next/image';
import { useState } from 'react';
import styles from './study.module.css';

const finishes = ['Lavender', 'Porcelain', 'Obsidian'];
const views = [
  { name: 'Full view', suffix: '' },
  { name: 'WASD', suffix: '-keys' },
  { name: 'Dial', suffix: '-dial' },
];

export default function FinishViewer() {
  const [finish, setFinish] = useState(finishes[0]);
  const [view, setView] = useState(views[0]);
  return (
    <figure id="finishes" className={styles.viewer} aria-label="Compare Forma 75 finishes">
      <div className={styles.render} data-finish={finish}>
        <Image src={'/art/forma-' + finish.toLowerCase() + view.suffix + '.webp'}
          alt={'Forma 75 in ' + finish + ', ' + view.name} width={1800} height={1120} unoptimized />
      </div>
      <figcaption>
        <div role="group" aria-label="Finish">
          {finishes.map(name => (
            <button key={name} aria-pressed={name === finish} onClick={() => setFinish(name)}>
              <i data-finish={name} />{name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Camera angle">
          {views.map(angle => (
            <button key={angle.name} aria-pressed={angle === view} onClick={() => setView(angle)}>
              {angle.name}
            </button>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
