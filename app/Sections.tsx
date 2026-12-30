'use client';

import Image from 'next/image';
import Link from 'next/link';
import BehindTheBuild from './process/BehindTheBuild';
import { Logo } from './Header';
import Reveal from './Reveal';
import Services from './Services';

export default function Sections() {
  return (
    <>
      <section className="panel" id="services">
        <div>
          <h2>
            <Reveal>Services</Reveal>
          </h2>
          <a className="line" href="/enquire?from=services">
            Tell us about your project →
          </a>
        </div>
        <div className="rows">
          <Services />
        </div>
        <a className="line bottom" href="#process">
          Behind the build ↓
        </a>
      </section>
      <BehindTheBuild />
      <section className="panel" id="studio" aria-labelledby="studio-title">
        <figure className="studio-desk" aria-hidden="true">
          <div>
            <Image src="/art/studio-desk.webp" alt="" fill unoptimized />
          </div>
        </figure>
        <div className="studio-copy">
          <p>Studio</p>
          <h2 id="studio-title">
            <Reveal>Independent</Reveal> <Reveal>creative studio.</Reveal>
          </h2>
          <p>
            From the first sketch to the live site, you work with the people who design and build it.
          </p>
          <div className="studio-links">
            <a className="line" href="/work">See our work →</a>
            <a className="line" href="#contact">
              Let’s talk <span className="arrow">↓</span>
            </a>
          </div>
        </div>
      </section>
      <section className="panel contact-scene" id="contact">
        <div>
          <h2>
            <Reveal>Let’s talk.</Reveal>
          </h2>
          <p>Tell us what you’re launching. We’ll put together a free quote with scope, timing and cost.</p>
          <Link className="pill" href="/enquire" prefetch>
            Plan a project →
          </Link>
        </div>
        <div className="plane" aria-hidden="true" />
        <span id="pricing" className="marker" aria-hidden="true" />
        <footer>
          <Logo home />
          <a href="#home" className="line">
            Back to top ↑
          </a>
        </footer>
      </section>
    </>
  );
}
