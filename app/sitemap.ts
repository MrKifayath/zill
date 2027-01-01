import type { MetadataRoute } from 'next';
import { offerings } from './services/offerings';
import { origin } from './seo';
import projects from '../projects.json';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: origin + '/' },
    { url: origin + '/privacy' },
    { url: origin + '/founders' },
    { url: origin + '/services' },
    ...offerings.map((item) => ({ url: origin + '/services/' + item.slug })),
    ...projects.map(({ slug }) => ({ url: origin + '/work/' + slug })),
  ];
}
