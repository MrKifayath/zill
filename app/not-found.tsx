import type { CSSProperties } from 'react';
import styles from './not-found.module.css';

export const metadata = {
  title: '404 · Page not found — Zill Studios',
  robots: { index: false, follow: false },
};

// A narrow strip of the numerals slips out of register, like the glass on the homepage.
const offsets = [-8, -16, -24, -32, -40, -48, -56, -64];

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div>
        <a className="zMark" href="/" aria-label="Zill Studios home" />
        <a href="/#work">
          Selected work <span aria-hidden="true">↗</span>
        </a>
      </div>
      <svg className={styles.type} viewBox="0 0 1000 520" aria-hidden="true">
        <defs>
          <text id="number" textAnchor="middle" x="484" y="474">
            404
          </text>
          <clipPath id="clear">
            <rect width="420" height="520" />
            <rect x="580" width="420" height="520" />
          </clipPath>
        </defs>
        <use href="#number" clipPath="url(#clear)" />
        {offsets.map((offset, i) => (
          <svg key={i} x={420 + 20 * i} width="20.6" height="520" overflow="hidden">
            <g transform={`translate(${-420 - 20 * i} 0)`}>
              <use href="#number" style={{ '--offset': `${offset}px` } as CSSProperties} />
            </g>
          </svg>
        ))}
      </svg>
      <footer>
        <h1>
          <span>404 · </span>Page not found.
        </h1>
        <a href="/">
          <span aria-hidden="true">←</span> Back home
        </a>
      </footer>
    </main>
  );
}
