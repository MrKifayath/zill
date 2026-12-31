import type { Metadata } from 'next';

export const origin = 'https://zill.website';
export const published =
  process.env.ZILL_INDEXING === 'true' &&
  process.env.NODE_ENV === 'production' &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');

export function pageMetadata(path: string, title: string, description: string, image?: string): Metadata {
  const url = new URL(path, origin).href;
  const images = image
    ? [new URL(image, origin).href]
    : [
        {
          url: origin + '/zill/share.jpg',
          type: 'image/jpeg',
          width: 1200,
          height: 630,
          alt: 'Zill Studios — Independent design and development studio',
        },
      ];
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: published, follow: published },
    openGraph: { type: 'website', siteName: 'Zill Studios', url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
