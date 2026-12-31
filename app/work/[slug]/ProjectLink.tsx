import styles from './study.module.css';

type Destination = {
  variable: string;
  fallback?: string;
};

// These are public, server-rendered links. Each case uses one destination in
// the gallery, chapter index and footer, including builds with demos pending.
const destinations: Record<string, Destination> = {
  'casa-sole': { variable: 'CASA_SOLE_URL', fallback: 'https://casa-sole.vercel.app/' },
  'forma-75': { variable: 'FORMA_URL', fallback: 'https://formakeys.vercel.app/' },
  'crumb-and-co': { variable: 'CRUMB_AND_CO_URL', fallback: 'https://crumbandco.wuaze.com/' },
  'spin-cycle': { variable: 'SPIN_CYCLE_URL', fallback: 'https://spin-cycle-three.vercel.app/' },
  korr: { variable: 'KORR_URL', fallback: 'https://github.com/MrKifayath/KORR/releases/latest' },
  'closexpay-dashboard': { variable: 'CLOSEXPAY_DASHBOARD_URL' },
  'closexpay-invoicing': { variable: 'CLOSEXPAY_INVOICING_URL' },
  'finmatrix-dashboard': { variable: 'FINMATRIX_DASHBOARD_URL' },
};

function projectUrl({ variable, fallback }: Destination) {
  const address = process.env[variable]?.trim();
  const local = process.env.NODE_ENV === 'development';
  if (!address) return fallback;
  const url = URL.parse(/^https?:\/\//i.test(address) ? address : 'https://' + address);
  if (
    !url ||
    url.username ||
    url.password ||
    !url.hostname.includes('.') ||
    (!local &&
      (url.protocol !== 'https:' || /^127\./.test(url.hostname) || url.hostname === '0.0.0.0')) ||
    (!/^https?:\/\//i.test(address) && address.includes('://'))
  ) {
    throw new Error('Set ' + variable + ' to a public HTTPS URL without credentials or leave it empty.');
  }
  return url.href;
}

export default function ProjectLink({ slug, icon = false }: { slug: string; icon?: boolean }) {
  const target = destinations[slug];
  if (!target) return null;
  const website = projectUrl(target);
  if (!website) return null;
  const release = slug === 'korr' && website === target.fallback;
  const label = release ? 'View Windows release' : 'Visit website';
  return (
    <a
      href={website}
      className={icon ? undefined : styles.launch}
      target="_blank"
      rel="noopener noreferrer"
      data-project-link={icon ? 'icon' : 'text'}
      title={icon ? label : undefined}
      aria-label={icon ? label + ' (opens in new tab)' : undefined}
    >
      {icon ? (
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M13.5 4H20v6.5M20 4l-9.5 9.5M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" />
        </svg>
      ) : (
        <>
          {label} <span aria-hidden="true">↗</span>
        </>
      )}
    </a>
  );
}
