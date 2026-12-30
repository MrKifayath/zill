'use client';

import { useEffect, useRef } from 'react';
import { quoteLight } from './quoteLight';
import './pricing.css';

export default function Pricing() {
  const section = useRef<HTMLElement>(null);
  useEffect(() => quoteLight(section.current!), []);
  return (
    <section id="pricing" aria-labelledby="quote-title" ref={section}>
      <canvas className="quote-ray" aria-hidden="true" />
      <p className="quote-label">Pricing<i aria-hidden="true" /></p>
      <h2 id="quote-title">
        A quote, <br />on your terms.<i aria-hidden="true" />
      </h2>
      <p className="quote-copy">
        <span>We’ll send a free quote with the scope, timeline and cost.<i aria-hidden="true" /></span>{' '}
        <span>No obligation. No <span style={{ whiteSpace: 'nowrap' }}>follow-up</span> unless you ask.<i aria-hidden="true" /></span>
      </p>
      <a className="pill" href="#contact">
        Get a free quote <span aria-hidden="true" className="arrow">↗</span>
      </a>
    </section>
  );
}
