import Dock from './zill/Dock';
import Opening from './zill/Opening';
import { Exposure, Studio, Contact } from './zill/Sections';
import { services } from './zill/services';
import { origin, pageMetadata } from './seo';

export const metadata = pageMetadata(
  '/',
  'Zill Studios — Web Design, Branding & Development',
  'Independent design and development studio building brand identities, interactive websites, e-commerce stores and custom software. Explore selected work by Zill Studios.',
  '/zill/media/studio.webp',
);

const studio = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Zill Studios',
  url: origin + '/',
  logo: origin + '/zill/mark.svg',
};

export default function Home() {
  return (
    <>
      <link
        rel="preload"
        as="font"
        href="/zill/onest-latin-wght-normal.woff2"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      <link rel="preload" as="image" href="/zill/media/field.webp" fetchPriority="high" />
      <link rel="preload" as="fetch" href="/zill/seam.glsl" crossOrigin="anonymous" />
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
