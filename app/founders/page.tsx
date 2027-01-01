import StudioLink from "./StudioLink";
import { pageMetadata } from '../seo';
import shared from '../privacy/privacy.module.css';
import styles from './founders.module.css';
import './travel.css';

export const metadata = pageMetadata(
  '/founders',
  'Founders — Zill Studios',
  'Meet Kifayatullah and Snehal, the developer and designer who founded Zill Studios in India.',
);

export default function Founders() {
  return (
    <main className={shared.policy}>
      <div className={shared.mast} data-founders-mast="">
        <nav aria-label="Studio">
          <a href="/" className="zMark" aria-label="Zill Studios home" />
        </nav>
        <h1 tabIndex={-1}>Founders.</h1>
      </div>
      <section className={styles.people} aria-label="Meet the founders">
        <div className={styles.intro}>
          <StudioLink back className={styles.back}><span aria-hidden>←</span>Back to Studio</StudioLink>
          <p>
            We started Zill Studios in India because we wanted to design and build together.
            We test ideas in the browser early, while there’s still room to change them.
          </p>
        </div>
        <article>
          <small>Co-founder / Full-stack developer</small>
          <h2>Kifayatullah</h2>
          <p>
            Based in Bengaluru, Kifayatullah has over two years of experience in full-stack
            development. His work spans the interfaces people use and the systems behind them,
            from interactive websites to payment dashboards.
          </p>
        </article>
        <article>
          <small>Co-founder / Designer</small>
          <h2>Snehal</h2>
          <p>
            Snehal brings two years of design experience and a background in human resources
            to Zill. She works on how a brand looks and feels, from the type and colours that
            give it character to the way a page guides the reader.
          </p>
        </article>
        <a className={shared.request} href="/enquire">Let’s create ↗</a>
      </section>
    </main>
  );
}
