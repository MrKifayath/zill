import type { MetadataRoute } from 'next';
import { origin, published } from './seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: published ? origin + '/sitemap.xml' : undefined,
  };
}
