'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import projects from '../projects.json';
import { attachStage, anchors, reelLength, remember } from './motion';
import Reveal from './Reveal';
import KorrScreen from './KorrScreen';
import { switchEdition } from './switchEdition';
import { motionPreference } from './motionPreference';

function Preview({ index }: { index: number }) {
  const item = projects[index];
  return (
    <Link
      className="preview"
      href={'/work/' + item.slug}
      aria-label={'Open ' + item.name}
      onClick={() => remember(index, 'preview')}
    >
      {item.slug === 'forma-75' ? (
        <span className="forma-poster" aria-hidden="true">
          <Image src="/art/forma-hero.webp" width={1536} height={1024} alt="" unoptimized loading="eager" />
          <span>FORMA <em>75</em></span>
          <Image src="/art/forma-hero.webp" width={1536} height={1024} alt="" unoptimized loading="eager" />
        </span>
      ) : item.slug !== 'korr' ? (
        <Image
          src={'/art/' + item.art}
          unoptimized
          fill
          alt=""
        />
      ) : (
        <KorrScreen />
      )}
    </Link>
  );
}

export default function Stage() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  useLayoutEffect(() => {
    if (!motionPreference().matches) return attachStage(root.current!, setActive);
  }, []);
  const item = projects[active];
  return (
    <section className="reel" style={{height: `calc(var(--screen) * ${reelLength})`}} ref={root} id="home" aria-label="Introduction and selected work">
      {anchors.map((id, i) => (
        <div className="marker" key={id} id={id} style={{ top: 'calc(var(--screen) * ' + (1.25 + i) + ')' }} />
      ))}
      <div className="stage daylight">
        <div className="gallery">
          <div className="work-glass" aria-hidden="true">
            <div className="work-pane">
              <canvas />
            </div>
          </div>
          <div className="info">
            <p>
              <span>0{active + 1} / 0{projects.length}</span> {item.category} · {item.status}
            </p>
            <div aria-live="polite" aria-atomic="true" key={item.slug}>
              <h2 className={item.name.length > 14 ? 'long-title' : undefined}>
                <Reveal>{item.name}</Reveal>
              </h2>
              <p>{item.summary}</p>
            </div>
            <Link
              className="pill project-link"
              href={'/work/' + item.slug}
              onClick={() => remember(active, 'project-link')}
            >
              View project <span className="diagonal" aria-hidden="true">→</span>
            </Link>
            <div className="tools">
              <button className="arrow prev" aria-label="Previous project">
                ↑
              </button>
              <button className="arrow next" aria-label="Next project">
                ↓
              </button>
              <a href="/work" className="line" onClick={() => remember(active, 'tools a')}>
                All projects
              </a>
            </div>
          </div>
          <div className="media">
            {projects.map((p, i) => (
              <Preview key={p.slug} index={i} />
            ))}
          </div>
        </div>
        <div className="hero">
          <div className="sky" />
          <div className="intro">
            <h1>
              <Reveal>We design</Reveal> <Reveal>and build</Reveal> <Reveal>brands.</Reveal>
            </h1>
            <p>
              We create visual identities, websites and motion for product launches and rebrands.
            </p>
            <div>
              <a href="#work" className="pill">
                <span>View work</span> <span className="diagonal">↓</span>
              </a>
              <a href="#services" className="line">
                Our services
              </a>
            </div>
          </div>
          <span className="hint desktop">Drag to rotate</span>
          <a className="hint mobile" href="/work">
            All projects →
          </a>
        </div>
      </div>
      <div className="sculpture">
        <div className="artbox">
          <div className="poster" />
        </div>
        <canvas className="floor" aria-hidden="true" />
        <canvas className="cpu" aria-hidden="true" />
        <canvas className="glass" aria-hidden="true" />
        <button
          type="button"
          className="drag"
          aria-label="Turn the glass ring"
          aria-describedby="ring-controls"
        />
        <span id="ring-controls" hidden>
          Drag, tap, or use the arrow keys to turn the ring.
        </span>
      </div>
      <div className="playback">
        <a className="desktop project-index" href="/work">All projects →</a>
        <button className="replay" type="button">
          <span aria-hidden="true">↻</span> Replay intro
        </button>
        <button className="motion-toggle" type="button" onClick={switchEdition} aria-label="Reduce motion">
          <svg aria-hidden="true" viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor">
            <path d="M4 2h2.5v12H4zm5.5 0H12v12H9.5z" />
            <path d="M4 1.5 14 8 4 14.5z" />
          </svg>
          <span>Reduce motion</span>
        </button>
      </div>
      <button className="skip" type="button">
        Skip intro
      </button>
      <noscript>
        <style>
          {
            '.reel{height:auto!important}.sculpture{position:absolute!important}.stage{position:relative}.gallery,.replay,.skip,.hint.desktop,.sculpture canvas,.drag{display:none}.marker{top:var(--screen)!important}.static-work{padding:40px var(--edge)}.static-work a{display:block;margin:25px 0}'
          }
        </style>
        <div className="static-work">
          <h2>Selected work</h2>
          {projects.map((p) => (
            <a key={p.slug} href={'/work/' + p.slug}>
              {p.name} ↗<br />
              {p.summary}
            </a>
          ))}
          <a href="/work">All projects ↗</a>
        </div>
      </noscript>
    </section>
  );
}
