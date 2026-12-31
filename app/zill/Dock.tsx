'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import projects from '../../projects.json';
import { services } from './services';
import ProjectMenu from './ProjectMenu';
import './dockStudies.css';

const links = ['home', 'work', 'services', 'studio', 'contact'];
type Menu = 'work' | 'services';
const studies = ['Current', 'Fold', 'Rail', 'Ink'] as const;
type Study = (typeof studies)[number];
const icons = {
  work: <path d="M4 8h16v12H4zM7 4h10" />,
  services: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
  studio: <path d="M4 20V7l8-4 8 4v13H4ZM9 20v-8l6-3v11" />,
  talk: <path d="M5 19 18 6M6 6h12v12" />,
};

function Glyph({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {icons[name]}
    </svg>
  );
}
const artwork = ({ slug }: (typeof projects)[number]) =>
  ({
    '--thumb': 'url("/zill/media/' + slug + '-small.webp")',
  }) as CSSProperties;

function WorkLinks({ prefix, query }: { prefix: string; query: string }) {
  const [preview, show] = useState(0);
  const project = projects[preview];
  return (
    <div className="zTray">
      <div className="zMenuHead">
        <a href={prefix + '#work'}>
          Selected work <span>↓</span>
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
              href={'/work/' + item.slug + query}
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
          href={'/work/' + project.slug + query}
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
  const [study, setStudy] = useState<Study>();
  const [comparing, setComparing] = useState(false);
  const [open, setOpen] = useState<Menu | 'main' | null>(null);
  const fold = study === 'Fold',
    rail = study === 'Rail',
    ink = study === 'Ink';
  const query = study ? '?nav=' + study.toLowerCase() : '';
  const prefix = path === '/' ? '' : '/' + query;
  const [warm, setWarm] = useState(false);
  const [active, setActive] = useState('');
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    const nav = dock.current!;
    const params = new URLSearchParams(
      process.env.NEXT_PUBLIC_ZILL_STUDIES === 'true' ? location.search : '',
    );
    function syncStudy() {
      const name =
        process.env.NEXT_PUBLIC_ZILL_STUDIES === 'true' &&
        new URLSearchParams(location.search).get('nav');
      setStudy(studies.find((s) => s.toLowerCase() === name));
    }
    syncStudy();
    window.addEventListener('popstate', syncStudy, { signal });
    if (params.get('dock') === 'preview') delete nav.dataset.concept;
    else nav.dataset.concept = params.get('dock') === 'index' ? 'index' : 'sheet';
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
        path.startsWith('/work')
          ? 'work'
          : path.startsWith('/services')
            ? 'services'
            : path === '/enquire'
              ? 'contact'
              : section?.id || 'home',
      );
    };
    update();
    window.addEventListener('scroll', update, { signal, passive: true });
    window.addEventListener('resize', update, { signal });
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!nav.contains(event.target as Node) && !(event.target as Element).closest('.zBrief'))
          setOpen(null);
        if (!(event.target as Element).closest('.zStudySwitch')) setComparing(false);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
        setComparing(false);
        const button = nav.querySelector<HTMLButtonElement>('.zBar > button[aria-expanded=true]');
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
  }, [path, fold]);

  function trigger(menu: Menu, label: string) {
    return (
      <button
        className="zDestination"
        aria-label={label}
        type="button"
        aria-expanded={open === menu}
        aria-controls={menu + 'Links'}
        aria-current={active === menu ? 'location' : undefined}
        onPointerEnter={() => {
          if (menu === 'work') setWarm(true);
        }}
        onFocus={() => {
          if (menu === 'work') setWarm(true);
        }}
        onClick={() => setOpen(open === menu ? (ink ? 'main' : null) : menu)}
      >
        {rail ? (
          <>
            <Glyph name={menu} />
            <span>{label}</span>
          </>
        ) : (
          label
        )}
      </button>
    );
  }

  return (
    <>
      {study && (
        <div className="zStudySwitch" role="group" aria-label="Mobile navigation previews">
          {active !== 'home' && !comparing ? (
            <button
              className="zStudyPeek"
              type="button"
              onClick={() => setComparing(true)}
              aria-label="Compare navigation concepts"
            >
              {study} ⌄
            </button>
          ) : (
            studies.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === study}
                onClick={() => {
                  const url = new URL(location.href);
                  url.searchParams.set('nav', name.toLowerCase());
                  history.replaceState(null, '', url);
                  setOpen(null);
                  setStudy(name);
                  setComparing(false);
                }}
              >
                {name}
              </button>
            ))
          )}
        </div>
      )}
      <nav
        ref={dock}
        aria-label="Main"
        className="zDock"
        data-concept="sheet"
        data-study={study?.toLowerCase()}
        data-open={!!open}
        data-menu={open ?? ''}
        onClick={(event) => {
          const link = (event.target as Element).closest('a');
          if (link) setOpen(ink && link.matches('.zTalk') ? 'main' : null);
        }}
        onBlur={(event) => {
          if (ink && event.relatedTarget instanceof Element && event.relatedTarget.closest('.zBrief'))
            return;
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
        }}
      >
        <div className="zBar">
          <a className="zMark" href={prefix + '#home'} aria-label="Zill Studios home" />
          {fold && (
            <>
              <button
                type="button"
                className="zToggle"
                aria-expanded={!!open}
                aria-controls={open ? open + 'Links' : 'mainLinks'}
                onClick={() => setOpen(open === 'main' ? null : 'main')}
              >
                <i aria-hidden="true" />
                {!open ? 'Menu' : open === 'main' ? 'Close' : 'Back'}
              </button>
              <div className="zMenu" id="mainLinks" inert={open !== 'main'}>
                <div className="zTray">
                  {(['work', 'services'] as const).map((menu) => (
                    <button
                      key={menu}
                      type="button"
                      aria-controls={menu + 'Links'}
                      onClick={() => {
                        dock.current
                          ?.querySelector<HTMLButtonElement>('.zToggle')
                          ?.focus({ preventScroll: true });
                        if (menu === 'work') setWarm(true);
                        setOpen(menu);
                      }}
                    >
                      {menu === 'work' ? 'Work' : 'Services'}
                      <sup>0{menu === 'work' ? projects.length : services.length}</sup>
                      <span aria-hidden="true">→</span>
                    </button>
                  ))}
                  <a href={prefix + '#studio'}>
                    Studio <span aria-hidden="true">↓</span>
                  </a>
                </div>
              </div>
            </>
          )}
          {ink && (
            <button
              className="zToggle"
              type="button"
              aria-expanded={!!open}
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen(open ? null : 'main')}
            >
              <span key={active}>
                {active === 'home' ? 'Menu' : active === 'contact' ? 'Contact' : active}
              </span>
              <i aria-hidden="true" />
            </button>
          )}
          {trigger('work', 'Work')}
          <div
            className="zMenu"
            id="workLinks"
            data-warm={warm || open === 'work'}
            inert={open !== 'work'}
          >
            <WorkLinks prefix={prefix} query={query} />
          </div>
          {trigger('services', 'Services')}
          <div className="zMenu" id="servicesLinks" inert={open !== 'services'}>
            <div className="zTray">
              <div className="zMenuHead">
                <a href={path === '/' ? '#services' : '/services'}>
                  Go to Services <span>↓</span>
                </a>
              </div>
              <div className="zList">
                {services.map(({ slug, title }, i) => (
                  <a
                    key={slug}
                    href={path === '/' ? '#services/' + slug : '/services/' + slug}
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
          <a
            className="zDestination"
            href={prefix + '#studio'}
            aria-label="Studio"
            aria-current={active === 'studio' ? 'location' : undefined}
          >
            {rail ? (
              <>
                <Glyph name="studio" />
                <span>Studio</span>
              </>
            ) : (
              'Studio'
            )}
          </a>
          <a className="zTalk zProject" href="/enquire" aria-label="Let’s create" aria-haspopup="dialog">
            {rail || ink ? (
              <Glyph name="talk" />
            ) : (
              <>
                Let’s create <span>↗</span>
              </>
            )}
          </a>
        </div>
      </nav>
      <ProjectMenu />
    </>
  );
}
