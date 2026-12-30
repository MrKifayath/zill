'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import projects from '../../projects.json';
import { services } from './services';
import ProjectMenu from './ProjectMenu';

const links = ['home', 'work', 'services', 'studio', 'contact'];
type Menu = 'work' | 'services';
const covers: Record<string, string> = {
  'forma-75': 'forma-lavender-dial.webp',
  korr: 'korr-matte.webp',
  'casa-sole': 'casa-entrance.webp',
};
const artwork = ({ slug, art }: (typeof projects)[number]) => ({
  backgroundImage: 'url("/art/' + (covers[slug] ?? art) + '")',
});

function WorkLinks({ prefix }: { prefix: string }) {
  const [preview, show] = useState(0);
  const project = projects[preview];
  return (
    <div className="zTray">
      <div className="zMenuHead">
        <a href={prefix + '#work'}>
          Selected work <span>↓</span>
        </a>
        <a href="/work">
          All projects ({projects.length}) <span>↗</span>
        </a>
      </div>
      <div className="zDirectory">
        <div
          className="zList"
          style={{ '--preview': preview, '--count': projects.length } as CSSProperties}
        >
          {projects.map((item, i) => (
            <a
              key={item.slug}
              data-preview={i === preview}
              style={{ '--row': i } as CSSProperties}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') show(i);
              }}
              onFocus={() => show(i)}
              href={'/work/' + item.slug}
            >
              <span className="zThumb" style={artwork(item)} />
              <span className="zNo" aria-hidden="true">
                0{i + 1}
              </span>
              <span>{item.name}</span>
              <span className="zKind">{item.category}</span>
              <span className="zGo" aria-hidden="true">
                ↗
              </span>
            </a>
          ))}
        </div>
        <a
          className="zProof"
          href={'/work/' + project.slug}
          tabIndex={-1}
          aria-label={'View ' + project.name}
        >
          <div>
            {projects.map((item, i) => (
              <span key={item.slug} style={artwork(item)} data-visible={i === preview} />
            ))}
          </div>
          <p key={project.slug}>{project.category}</p>
        </a>
      </div>
    </div>
  );
}

export default function Dock() {
  const path = usePathname();
  const prefix = path === '/' ? '' : '/';
  const [open, setOpen] = useState<Menu | null>(null);
  const [active, setActive] = useState('');
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const nav = dock.current!;
    const study = new URLSearchParams(location.search).get('dock');
    if (study === 'preview') delete nav.dataset.concept;
    else nav.dataset.concept = study === 'index' ? 'index' : 'sheet';
    // Measure both layouts at their final widths, independent of the
    // animating shell. Text size and short viewports can change the height.
    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const menu = target.parentElement!.id;
        nav.style.setProperty('--' + menu, target.getBoundingClientRect().height + 'px');
      }
    });
    nav.querySelectorAll('.zTray').forEach((tray) => observer.observe(tray));
    const sections = links.map((id) => document.getElementById(id));
    const update = () => {
      const section = sections.findLast(
        (el) => el && el.getBoundingClientRect().top <= innerHeight * 0.5,
      );
      setActive(
        path.startsWith('/work') ? 'work' : path === '/enquire' ? 'contact' : section?.id || 'home',
      );
    };
    update();
    window.addEventListener('scroll', update, { signal, passive: true });
    window.addEventListener('resize', update, { signal });
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!nav.contains(event.target as Node)) setOpen(null);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        const button = nav.querySelector<HTMLButtonElement>('button[aria-expanded=true]');
        if (button) {
          setOpen(null);
          button.focus({ preventScroll: true });
        }
      },
      { signal },
    );
    return () => {
      observer.disconnect();
      abort.abort();
    };
  }, [path]);

  function trigger(menu: Menu, label: string) {
    return (
      <button
        type="button"
        aria-expanded={open === menu}
        aria-controls={menu + 'Links'}
        aria-current={active === menu ? 'location' : undefined}
        onClick={() => setOpen(open === menu ? null : menu)}
      >
        {label}
      </button>
    );
  }

  return (
    <>
      <nav
        ref={dock}
        aria-label="Main"
        className="zDock"
        data-concept="sheet"
        data-open={!!open}
        data-menu={open ?? ''}
        onClick={(event) => {
          if ((event.target as Element).closest('a')) setOpen(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
        }}
      >
        <div className="zBar">
          <a className="zMark" href={prefix + '#home'} aria-label="Zill Studios home" />
          {trigger('work', 'Work')}
          <div className="zMenu" id="workLinks" inert={open !== 'work'}>
            <WorkLinks prefix={prefix} />
          </div>
          {trigger('services', 'Services')}
          <div className="zMenu" id="servicesLinks" inert={open !== 'services'}>
            <div className="zTray">
              <div className="zMenuHead">
                <a href="/services">
                  Go to Services <span>↗</span>
                </a>
              </div>
              <div className="zList">
                {services.map(({ slug, title }, i) => (
                  <a
                    key={slug}
                    href={'/services/' + slug}
                    aria-current={path === '/services/' + slug ? 'page' : undefined}
                    style={{ '--row': i } as CSSProperties}
                  >
                    <span className="zNo" aria-hidden="true">
                      0{i + 1}
                    </span>
                    <span>{title}</span>
                    <span className="zGo" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
          <a href={prefix + '#studio'} aria-current={active === 'studio' ? 'location' : undefined}>
            Studio
          </a>
          <a className="zTalk zProject" href="/enquire" aria-haspopup="dialog">
            Let’s talk <span>↗</span>
          </a>
        </div>
      </nav>
      <ProjectMenu />
    </>
  );
}
