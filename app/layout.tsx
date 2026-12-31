import '@fontsource-variable/dm-sans';
import '@fontsource-variable/inter';
import './globals.css';
import './enquire/form.css';
import './zill/site.css';
import ProjectTravel from './zill/ProjectTravel';

export const metadata = {
  title: 'Zill Studios — Independent design and development',
  description: 'Visual identities, websites and motion for product launches and rebrands.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-full-motion="" suppressHydrationWarning>
      <body>
        {children}
        <ProjectTravel />
      </body>
    </html>
  );
}
