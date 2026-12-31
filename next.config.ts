import type { NextConfig } from 'next';

// Static Next pages include inline hydration scripts and animation styles.
// Development also needs the local refresh connection and compiler.
const policy = [
  "default-src 'self'",
  "base-uri 'none'",
  "script-src-attr 'none'",
  "worker-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://*.clarity.ms",
  "script-src 'self' 'unsafe-inline' https://www.clarity.ms https://scripts.clarity.ms",
  "style-src 'self' 'unsafe-inline'",
].join('; ');

const release = process.env.VERCEL_ENV === 'production' || process.env.ZILL_INDEXING === 'true';

const config: NextConfig = {
  async redirects() {
    return release
      ? [
          {
            source: '/work/:slug/:view(proof|folio|pair|atlas)',
            destination: '/work/:slug',
            permanent: false,
          },
        ]
      : [];
  },
  env: {
    NEXT_PUBLIC_ZILL_STUDIES: String(!release),
    NEXT_PUBLIC_CONTACT_ENABLED: String(
      Boolean(process.env.RESEND_API_KEY?.trim() && process.env.CONTACT_TO?.trim()),
    ),
  },
  poweredByHeader: false,
  outputFileTracingIncludes: { '/preview/*': ['./private/previews/*.bin'] },
  images: {
    localPatterns: [
      { pathname: '/art/**', search: '' },
      { pathname: '/zill/media/**', search: '' },
    ],
    maximumRedirects: 0,
  },
  async headers() {
    const headers = [
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()',
      },
      { key: 'X-DNS-Prefetch-Control', value: 'off' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
    ];
    if (process.env.NODE_ENV === 'production') {
      headers.push(
        { key: 'Content-Security-Policy', value: policy },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      );
    }
    return [
      { source: '/:path*', headers },
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
          { key: 'X-Robots-Tag', value: 'noindex' },
        ],
      },
      {
        source: '/art/finance/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, noimageindex' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
  devIndicators: false,
  turbopack: { root: process.cwd() },
};
export default config;
