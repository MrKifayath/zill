import Image from 'next/image';
import { notFound } from 'next/navigation';
import projects from '../../../projects.json';
import Dock from '../../zill/Dock';
import { offerings } from '../offerings';
import { pageMetadata, origin } from '../../seo';
import { artwork, galleries } from '../../work/galleries';
import s from './service.module.css';

type Props = { params: Promise<{ service?: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ service: [] }, ...offerings.map(({ slug }) => ({ service: [slug] }))];
}
async function resolveService({ params }: Props) {
  const { service = [] } = await params;
  if (!service.length) return null;
  const item = offerings.find((o) => o.slug === service[0]);
  if (!item || service.length > 1) notFound();
  return item;
}
function cover(slug: string) {
  return artwork(galleries.find((g) => g.slug === slug)!.frames[0][0]);
}
const coverAlt: Record<string, string> = {
  'forma-75': 'Close-up of the ridged dial on a lavender keyboard',
  'casa-sole': 'Arched entrance to the virtual architecture gallery',
  'crumb-and-co': 'Takeaway coffee cups with burgundy lids and the bakery’s curved motif',
  'spin-cycle': 'The laundry’s red symbol and cream lettering embroidered on denim',
  korr: 'KORR wordmark on a black and yellow background',
  'closexpay-dashboard': 'Payment overview showing collections, payouts and settlements',
  'closexpay-invoicing': 'Invoice ageing report grouping balances by due date',
  'finmatrix-dashboard': 'Merchant balance showing available funds and pending settlements',
};
const projectLabel: Record<string, string> = {
  'closexpay-dashboard': 'CloseXPay payments',
  'finmatrix-dashboard': 'FinMatrix dashboard',
};
const number = (i: number) => String(i + 1).padStart(2, '0');
export async function generateMetadata(props: Props) {
  const item = await resolveService(props);
  return item
    ? pageMetadata(
        '/services/' + item.slug,
        (item.searchTitle ?? item.title) + ' | Zill Studios',
        item.description,
        cover(item.work[0]),
      )
    : pageMetadata(
        '/services',
        'Branding, Web Design & Software Services | Zill Studios',
        'Work with Zill Studios in India on a new brand, website redesign, online store or custom software. Explore our services, project examples and ongoing support.',
        cover('casa-sole'),
      );
}
export default async function ServicesPage(props: Props) {
  const item = await resolveService(props);
  const index = item ? offerings.indexOf(item) : -1;
  const next = offerings[(index + 1) % offerings.length];
  const link = '/enquire' + (item ? '?need=' + encodeURIComponent(item.need) : '?from=services');
  return (
    <>
      <main className={s.page}>
        <div className={s.head}>
          <a href="/#home" className="zMark" aria-label="Zill Studios home" />
          <a href={item ? '/services' : '/#services'}>
            ← &nbsp; {item ? 'All services' : 'Back to studio'}
          </a>
        </div>
        {item ? (
          <>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'Service',
                  name: item.title,
                  description: item.description,
                  url: origin + '/services/' + item.slug,
                  provider: { '@type': 'Organization', name: 'Zill Studios', url: origin },
                }),
              }}
            />
            <section className={s.hero}>
              <div>
                <small>Service &nbsp; / &nbsp; {number(index)}</small>
                <h1>{item.title}</h1>
                <p>{item.intro}</p>
                <a className={s.cta + ' zProject'} href={link}>
                  {item.action} &nbsp; ↗
                </a>
              </div>
              <a className={s.heroArt} href={'/work/' + item.work[0]}>
                <Image
                  src={cover(item.work[0])}
                  alt={coverAlt[item.work[0]]}
                  fill
                  sizes="(max-width:760px) 94vw, 47vw"
                  loading="eager"
                  fetchPriority="high"
                />
                <span>{projects.find((p) => p.slug === item.work[0])!.name} &nbsp; ↗</span>
              </a>
            </section>
            <section className={s.split}>
              <div>
                <small>Scope</small>
                <h2>{item.headline}</h2>
              </div>
              <ul>
                {item.items.map((name, i) => (
                  <li key={name}>
                    <small>{number(i)}</small>
                    {name}
                  </li>
                ))}
              </ul>
            </section>
            <section className={s.process}>
              <small>Process</small>
              <div>
                {item.steps.map(([title, body], i) => (
                  <article key={title}>
                    <small>{number(i)}</small>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </article>
                ))}
              </div>
            </section>
            <section className={s.work}>
              <h2>Selected work</h2>
              <div>
                {item.work.map((slug) => {
                  const p = projects.find((project) => project.slug === slug)!;
                  return (
                    <a key={slug} href={'/work/' + slug}>
                      <div>
                        <Image
                          src={cover(slug)}
                          alt={coverAlt[slug]}
                          fill
                          sizes="(max-width:760px) 94vw, 42vw"
                        />
                      </div>
                      {projectLabel[slug] ?? p.name}
                      <span>↗</span>
                    </a>
                  );
                })}
              </div>
            </section>
            <section className={s.split}>
              <h2>Questions</h2>
              <div>
                {item.faq.map(([q, a]) => (
                  <details key={q}>
                    <summary>{q}</summary>
                    <div><p>{a}</p></div>
                  </details>
                ))}
                <a className={s.cta + ' zProject'} href={link}>
                  {item.action} &nbsp; ↗
                </a>
              </div>
            </section>
            <a className={s.next} href={'/services/' + next.slug}>
              <small>Next service</small>
              {next.title} →
            </a>
          </>
        ) : (
          <>
            <h1>Services</h1>
            <div className={s.list}>
              {offerings.map((o, i) => (
                <a key={o.slug} href={'/services/' + o.slug}>
                  <small>{number(i)}</small>
                  <h2>{o.title}</h2>
                  <p>{o.description}</p>
                  <span>↗</span>
                </a>
              ))}
            </div>
            <a className={s.cta + ' zProject'} href={link}>
              Plan a project &nbsp; ↗
            </a>
          </>
        )}
      </main>
      <Dock />
    </>
  );
}
