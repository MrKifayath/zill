import { notFound } from 'next/navigation';
import Image from 'next/image';
import DemoPreview from './DemoPreview';
import Link from 'next/link';
import Dock from '../../zill/Dock';
import { offerings } from '../../services/offerings';
import CrumbStudy from './CrumbStudy';
import brand from './crumb.module.css';
import CasaStudy from './CasaStudy';
import FormaStudy from './FormaStudy';
import Proof from './proof/Proof';
import { galleries, artwork } from '../galleries';
import { Identity } from './Identity';
import KorrStudy from './KorrStudy';
import styles from './study.module.css';
import projects from '../../../projects.json';

import ProjectLink from './ProjectLink';
import { pageMetadata } from '../../seo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = projects.find((p) => p.slug === slug);
  if (!item) notFound();
  const frame = galleries.find((g) => g.slug === slug)?.frames[0][0];
  return pageMetadata(
    '/work/' + slug,
    item.name + ' — ' + item.category + ' | Zill Studios',
    item.detail,
    frame && !frame.startsWith('finance/') ? artwork(frame) : undefined,
  );
}

export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));
export default async function Project({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = projects.findIndex((p) => p.slug === slug);
  if (i === -1) notFound();
  const project = projects[i];
  const casa = slug === 'casa-sole';
  const forma = slug === 'forma-75';
  const korr = slug === 'korr';
  const crumb = slug === 'crumb-and-co';
  const Study = crumb ? CrumbStudy : casa ? CasaStudy : forma ? FormaStudy : korr ? KorrStudy : null;
  const gallery = galleries.find((item) => item.slug === slug);
  if (!gallery) notFound();
  const next = projects.find(
    (p) => p.slug === galleries[(galleries.indexOf(gallery) + 1) % galleries.length].slug,
  )!;
  const related = offerings.filter((service) => service.work.includes(slug));
  const finance = project.art.startsWith('finance/');
  const launch = <ProjectLink slug={slug} />;
  const story = (
    <article
      id="brief"
      data-finance={finance || undefined}
      className={crumb ? styles.study + ' ' + brand.study : styles.study}
      aria-label={project.name + ' case study'}
    >
      {finance && (
        <div className={styles.disclosure}>
          <span>Engineering work at CloseXPay</span>
          <span>Demo data · Full screens shown with sample transactions under NDA</span>
        </div>
      )}
      {Study ? (
        <Study />
      ) : (
        project.story?.map((part, i) => (
          <section key={part.title} id={finance ? [undefined, 'delivery', 'engineering'][i] : undefined}>
            <div className={styles.story}>
              <div>
                <p className={styles.label}>{part.label}</p>
                <h2>{part.title}</h2>
              </div>
              <p>{part.copy}</p>
            </div>
            {part.image &&
              (finance && 'width' in part ? (
                <figure className={styles.screen}>
                  <DemoPreview src={artwork(part.image)} alt={part.alt || part.label}>
                    <Image
                      src={artwork(part.image)}
                      width={part.width}
                      height={part.height}
                      alt={part.alt || part.label}
                      draggable={false}
                      unoptimized
                    />
                    <span className={styles.demoLabel}>
                      <span>{part.label} · Demo data</span>
                      <span>Inspect screen ↗</span>
                    </span>
                  </DemoPreview>
                </figure>
              ) : (
                <Image
                  src={'/art/' + part.image}
                  width={2400}
                  height={1500}
                  alt={part.alt || part.label}
                  className={styles.capture}
                  unoptimized
                />
              ))}
          </section>
        ))
      )}
      <aside className={styles.related}>
        <span>Related services</span>
        {related.map((item) => (
          <a key={item.slug} href={'/services/' + item.slug}>
            {item.title} ↗
          </a>
        ))}
      </aside>
      <div className={styles.end}>
        {launch}
        {gallery && (
          <a className="line" href="#gallery">
            Back to gallery ↑
          </a>
        )}
        <Link className="line" href="/enquire">
          Plan a similar project →
        </Link>
        <Link className="line" href={'/work/' + next.slug}>
          Next project · {next.name} →
        </Link>
      </div>
    </article>
  );
  return (
    <>
      <Proof
        project={project}
        frames={gallery.frames}
        next={next.slug}
        launch={launch}
        visit={<ProjectLink slug={slug} icon />}
      >
        {!crumb && !finance && <Identity slug={slug} />}
        {story}
      </Proof>
      <Dock />
    </>
  );
}
