import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Dock from '../../zill/Dock';
import Reveal from '../../Reveal';
import CrumbStudy from './CrumbStudy';
import brand from './crumb.module.css';
import CasaStudy from './CasaStudy';
import FormaStudy from './FormaStudy';
import KorrScreen from '../../KorrScreen';
import KorrStudy from './KorrStudy';
import styles from './study.module.css';
import projects from '../../../projects.json';

function demoUrl(value?: string) {
  const address = value?.trim();
  if (!address) return;
  const url = URL.parse(/^https?:\/\//i.test(address) ? address : 'https://' + address);
  if (url && !url.username && !url.password) return url.href;
}

export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));
export default async function Project({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = projects.findIndex((p) => p.slug === slug);
  if (i === -1) notFound();
  const project = projects[i];
  const next = projects[(i + 1) % projects.length];
  const casa = slug === 'casa-sole';
  const forma = slug === 'forma-75';
  const korr = slug === 'korr';
  const crumb = slug === 'crumb-and-co';
  const Study = crumb ? CrumbStudy : casa ? CasaStudy : forma ? FormaStudy : korr ? KorrStudy : null;
  const cover = crumb ? brand.cover : casa ? 'casa-cover' : forma ? 'forma-cover' : korr ? 'korr-cover' : styles.feature;
  const preview = process.env.NODE_ENV === 'development';
  const demo = crumb
    ? demoUrl(process.env.CRUMB_AND_CO_URL) || 'https://crumbandco.wuaze.com/'
    : casa
    ? demoUrl(process.env.CASA_SOLE_URL) || (preview && 'http://127.0.0.1:3200/')
    : forma && (demoUrl(process.env.FORMA_URL) || (preview && 'http://127.0.0.1:4186/'));
  const launch = !Study ? null : korr ? (
    <a className={styles.launch} href="https://github.com/MrKifayath/KORR/releases/latest" target="_blank" rel="noopener noreferrer">
      Download for Windows <span aria-hidden="true">↗</span>
    </a>
  ) : demo ? (
    <a className={styles.launch} href={demo} target="_blank" rel="noopener noreferrer">
      {crumb ? 'Visit website' : casa ? 'Explore in 3D' : 'Try the store'} <span aria-hidden="true">↗</span>
    </a>
  ) : (
    <a className={styles.launch} href="#film">Watch the film ↓</a>
  );
  return (
    <>
      <Dock />
      <main>
        <section className={'case study-cover ' + cover} data-illustrated={project.art.endsWith('.svg') || undefined}>
          <div className="case-art" style={!forma && !korr ? { backgroundImage: 'url(/art/' + project.art + ')' } : undefined} aria-hidden="true">
            {korr && <KorrScreen />}
            {forma && (
              <span className="forma-screen">
                <Image src={'/art/' + project.art} width={1280} height={800} alt="" unoptimized loading="eager" />
              </span>
            )}
          </div>
          <Link className="work-return" href={'/#' + (i === 0 ? 'work' : slug)}>
            <span aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12H3m8-8-8 8 8 8" />
                <path transform="translate(48 0)" d="M21 12H3m8-8-8 8 8 8" />
              </svg>
            </span>
            Back to work
          </Link>
          <div className="case-copy">
            <p>
              {project.category} &nbsp;/&nbsp; {project.status}
            </p>
            <h1>
              <Reveal>{project.name}</Reveal>
            </h1>
            <p>{project.detail}</p>
            {launch}
            {korr && <a className={'line ' + styles.compareLink} href="#compare">Compare views ↓</a>}
          </div>
          <a className="line" href="#study">{Study || slug === 'spin-cycle' ? 'Case study' : 'Project overview'} ↓</a>
        </section>
        <article id="study" className={crumb ? styles.study + ' ' + brand.study : styles.study} aria-label={project.name + ' case study'}>
          {Study ? <Study /> : project.story?.map(part => (
            <section key={part.title}>
              <div className={styles.story}>
                <div>
                  <p className={styles.label}>{part.label}</p>
                  <h2>{part.title}</h2>
                </div>
                <p>{part.copy}</p>
              </div>
              {'image' in part && (
                <Image src={'/art/' + part.image} width={1280} height={800} alt={part.alt} unoptimized className={styles.capture} />
              )}
            </section>
          ))}
          <div className={styles.end}>
            {launch}
            <Link className="line" href="/enquire">Plan a similar project →</Link>
            <Link className="line" href={'/work/' + next.slug}>Next project · {next.name} →</Link>
          </div>
        </article>
      </main>
    </>
  );
}
