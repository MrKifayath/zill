'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useLayoutEffect, useState } from 'react';
import projects from '../projects.json';
import Services from './Services';
import { Comparison, LaunchProof, phases } from './process/BehindTheBuild';
import { switchEdition } from './switchEdition';
import { Logo } from './Header';

function Method() {
  const [selected, choose] = useState<number | null>(null);
  const step = selected ?? 0;
  const phase = phases[step];
  return (
    <section id="process" className="folio-method" data-interactive={selected !== null}>
      <div>
        <h2>Behind the build</h2>
        <div className="method-list" role="group" aria-label="Choose a stage">
          {phases.map(({name}, i) => (
            <button key={name} type="button" aria-pressed={i === step} onClick={() => choose(i)}>
              <small>0{i+1}</small>{name}<span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
        <p aria-live="polite"><span key={step}>{phase.copy}</span></p>
      </div>
      <figure key={phase.name}>
        {step === 2 ? <Comparison /> : step === 3 ? <LaunchProof /> :
          <Image src={'/process/' + phase.art + '.webp'} alt={phase.alt} fill unoptimized />}
      </figure>
    </section>
  );
}

export default function Edition() {
  useLayoutEffect(() => {
    const hash = location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView({behavior:'instant'});
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('header nav a[href^="#"]'));
    const sections = links.map(link => document.getElementById(link.hash.slice(1))!);
    let active = -1;
    function mark() {
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const line = Math.max(115, innerHeight * .28);
      const next = end ? sections.length - 1 : sections.findLastIndex(el => el.getBoundingClientRect().top <= line);
      if (next === active) return;
      links[active]?.removeAttribute('aria-current');
      links[next]?.setAttribute('aria-current', 'location');
      active = next;
    }
    mark();
    // Only soften newly arriving spreads. Keep initial and linked content
    // fully visible, with no scroll-driven transforms or hidden resting state.
    const fade = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        fade.unobserve(entry.target);
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          entry.target.animate([{opacity:.52},{opacity:1}], {duration:360,easing:'ease-out'});
        }
      }
    });
    for (const section of sections) {
      if (section.getBoundingClientRect().top >= innerHeight) fade.observe(section);
    }
    window.addEventListener('scroll', mark, {passive:true});
    window.addEventListener('resize', mark);
    return () => {
      fade.disconnect();
      links[active]?.removeAttribute('aria-current');
      window.removeEventListener('scroll', mark);
      window.removeEventListener('resize', mark);
    };
  }, []);
  return (
    <main id="home" className="folio">
      <section className="folio-hero" data-phase="hero">
        <div>
          <p className="folio-caption">Independent creative studio</p>
          <h1>We design and<br />build <em>brands.</em></h1>
          <p className="folio-intro">We create visual identities, websites and motion for product launches and rebrands.</p>
          <div className="folio-actions">
            <a className="pill" href="#work">View work <span aria-hidden="true">↓</span></a>
            <a className="line" href="#services">Our services</a>
          </div>
        </div>
        <Image className="night-torus" src="/art/night-torus.webp" alt="" width={1600} height={1600}
          unoptimized loading="eager" />
        <button className="motion-toggle" type="button" onClick={switchEdition}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M4 1.5 14 8 4 14.5z" />
          </svg>
          Enable motion
        </button>
      </section>
      <section id="work" className="folio-work">
        <div className="folio-heading">
          <h2>Selected work <sup>0{projects.length}</sup></h2>
          <Link href="/work">All projects ↗</Link>
        </div>
        <div className="folio-projects">
          {projects.map((project, i) => (
            <Link key={project.slug} id={i ? project.slug : undefined} href={'/work/' + project.slug}>
              <figure><Image fill src={'/art/'+project.art} unoptimized alt="" /></figure>
              <h3>{project.name} <span aria-hidden="true">↗</span></h3>
              <p>{project.category} · {project.status}</p>
            </Link>
          ))}
        </div>
      </section>
      <section id="services" className="folio-services">
        <h2>Services</h2>
        <div>
          <Services />
          <Link className="line" href="/enquire?from=services">Tell us about your project →</Link>
        </div>
      </section>
      <Method />
      <section id="studio">
        <figure><Image src="/art/studio-desk.webp" alt="Glass prism casting light over a studio print" fill unoptimized /></figure>
        <div>
          <p className="folio-caption">Studio</p>
          <h2>Independent<br /><em>creative studio.</em></h2>
          <p>From the first sketch to the live site, you work with the people who design and build it.</p>
          <Link href="/work" className="line">See our work →</Link>
        </div>
      </section>
      <section id="contact">
        <span id="pricing" className="marker" aria-hidden="true" />
        <div>
          <h2>Let’s <em>talk.</em></h2>
          <p>Tell us what you’re launching. We’ll put together a free quote with scope, timing and cost.</p>
          <Link href="/enquire" className="pill">Plan a project →</Link>
        </div>
        <div className="plane" aria-hidden="true" />
      </section>
      <footer>
        <Logo home />
        <a href="#home">Back to top ↑</a>
      </footer>
    </main>
  );
}
