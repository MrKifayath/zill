import './zill/first-paint.css';
import './founders/travel.css';
import Dock from './zill/Dock';
import Opening from './zill/Opening';
import { Exposure, Studio, Contact } from './zill/Sections';
import { services } from './zill/services';
import { origin, pageMetadata } from './seo';

export const metadata = pageMetadata(
  '/',
  'Zill Studios — Web Design, Branding & Development in India',
  'Independent design and development studio based in India. We build brand identities, interactive websites and custom software for teams worldwide.',
);

const studio = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Zill Studios',
  founder: ['Kifayatullah', 'Snehal'].map((name) => ({ '@type': 'Person', name })),
  url: origin + '/',
  logo: origin + '/zill/mark.svg',
  address: { '@type': 'PostalAddress', addressCountry: 'IN' },
};

export default function Home() {
  return (
    <>
      <link rel="preload" as="image" href="/zill/media/field.webp" fetchPriority="high" />
      <link rel="preload" as="fetch" href="/zill/seam.glsl" crossOrigin="anonymous" />
      {/* Start GPU setup alongside hydration, even on a cold connection. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(() => {
        const canvas = document.createElement('canvas');
        if (!canvas.transferControlToOffscreen || !window.Worker || !window.createImageBitmap) return;
        try {
          const worker = new Worker('/zill/graphics.js', {type: 'module'});
          const offscreen = canvas.transferControlToOffscreen();
          const cancel = () => { worker.terminate(); delete window.zillOpening; };
          worker.onerror = cancel;
          worker.onmessage = cancel;
          const timeout = setTimeout(cancel, 10000);
          window.zillOpening = {canvas, worker, timeout};
          worker.postMessage({canvas: offscreen}, [offscreen]);
        } catch {}
      })();`,
        }}
      />
      <main className="zill">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(studio) }} />
        <Opening />
        <Exposure services={services} />
        <Studio />
        <Contact />
      </main>
      <Dock />
    </>
  );
}
