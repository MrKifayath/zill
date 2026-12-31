import '@fontsource-variable/dm-sans';
import Analytics from './Analytics';
import localFont from 'next/font/local';
import './globals.css';
import './enquire/form.css';
import './zill/site.css';
import ProjectTravel from './zill/ProjectTravel';

const inter = localFont({
  src: '../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--inter',
  display: 'swap',
});

export const metadata = {
  title: 'Zill Studios — Independent design and development',
  description: 'Visual identities, websites and motion for product launches and rebrands.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html className={inter.variable} lang="en" data-full-motion="" suppressHydrationWarning>
      <body>
        {children}
        <ProjectTravel />
        {process.env.VERCEL_ENV === 'production' && <Analytics />}
      </body>
    </html>
  );
}
