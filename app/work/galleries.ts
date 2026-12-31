export const galleries = [
  {
    slug: 'forma-75',
    frames: [
      ['forma-lavender-dial.webp', 'The dial'],
      ['forma-hero.webp', 'Forma 75'],
      ['forma-landing.webp', 'Product page'],
      ['forma-assembly.webp', 'Assembly'],
      ['forma-switches.webp', 'Switches'],
      ['forma-lighting.webp', 'Backlighting'],
    ],
  },
  {
    slug: 'casa-sole',
    frames: [
      ['casa-entrance.webp', 'Entrance gallery'],
      ['casa-sole.webp', 'The stone portal'],
      ['casa-oliva.webp', 'Villa Oliva, Mallorca'],
      ['casa-pietra.webp', 'Pietra, Liguria'],
      ['casa-corte.webp', 'Corte, Menorca'],
      ['casa-riva.webp', 'Riva, Sardinia'],
    ],
  },
  {
    slug: 'crumb-and-co',
    frames: [
      ['crumb/coffee-and-bakes.webp', 'Coffee and bakes'],
      ['crumb/sharing-a-pastry.webp', 'Sharing a pastry'],
      ['crumb/pastry-on-wrapping.webp', 'Packaging'],
      ['crumb/window.webp', 'Shop window'],
      ['crumb/counter.webp', 'The counter'],
      ['crumb/planner.webp', 'Order planner'],
    ],
  },
  {
    slug: 'spin-cycle',
    frames: [
      ['spin-cycle/jacket.webp', 'Embroidered jacket'],
      ['spin-cycle/embroidery.jpg', 'Identity detail'],
      ['spin-cycle/booking.jpg', 'Booking experience'],
    ],
  },
  {
    slug: 'korr',
    frames: [
      ['korr-cover.webp', 'KORR for Windows'],
      ['korr-selection.webp', 'Subject selection'],
      ['korr-matte.webp', 'Matte preview'],
      ['korr-checker.webp', 'Transparency'],
      ['korr-export.webp', 'Export settings'],
    ],
  },
  {
    slug: 'closexpay-dashboard',
    frames: [
      ['finance/gateway0.webp', 'Payment overview', 'finance/overview-preview.webp'],
      ['finance/gateway1.webp', 'Payment links', 'finance/links-preview.webp'],
      ['finance/gateway2.webp', 'Collection details', 'finance/collections-preview.webp'],
    ],
  },
  {
    slug: 'closexpay-invoicing',
    frames: [
      ['finance/invoice0.webp', 'Invoice ageing', 'finance/ageing-preview.webp'],
      ['finance/invoice1.webp', 'Recurring schedules', 'finance/schedule-preview.webp'],
      ['finance/invoice2.webp', 'Tax breakdown', 'finance/tax-preview.webp'],
    ],
  },
  {
    slug: 'finmatrix-dashboard',
    frames: [
      ['finance/matrix0.webp', 'Available balance', 'finance/balance-preview.webp'],
      ['finance/matrix1.webp', 'Transaction filters', 'finance/range-preview.webp'],
    ],
  },
];

export function artwork(file: string) {
  const preview = /^finance\/([a-z]+)-preview\.webp$/.exec(file);
  if (preview) return '/preview/' + preview[1];
  return file === 'spin-cycle/jacket.webp' ? '/zill/media/spin-cycle-wide.webp' : '/art/' + file;
}

export const viewers = ['proof', 'folio', 'pair', 'atlas'] as const;
export type Viewer = (typeof viewers)[number];
export function getViewer(value: string | null) {
  return viewers.find((view) => view === value);
}
export function returnToWork(view: Viewer, slug: string) {
  return '/?viewer=' + view + '&pick=' + slug + '#work';
}
