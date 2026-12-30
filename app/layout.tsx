import '@fontsource-variable/dm-sans';
import '@fontsource-variable/inter';
import './globals.css';
import './stage.css';
import './pages.css';
import './movement.css';
import './scenes.css';
import './edition.css';
import './zill/site.css';
import Scenes from './Scenes';

export const metadata = {
  title: 'Zill Studios — Independent design and development',
  description: 'Visual identities, websites and motion for product launches and rebrands.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Restore the saved palette before the first paint on a return visit. */}
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const mode = new URLSearchParams(location.search).get('motion');
            const choice = mode === 'full' || mode === 'reduce' ? mode : localStorage.getItem('studio-motion');
            if (choice === 'reduce' || (choice !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
              document.documentElement.setAttribute('data-reduced-motion', '');
            }
          } catch {}
        ` }} />
      </head>
      <body>
        {children}
        <Scenes />
      </body>
    </html>
  );
}
