import { services } from '../zill/services';

const details: Record<
  string,
  {
    title: string;
    headline: string;
    intro: string;
    work: string[];
    steps: [string, string][];
    faq: [string, string][];
  }
> = {
  'brand-identity': {
    title: 'Brand identity & logo design',
    headline: 'From a shop sign to a 24-pixel icon.',
    intro:
      'An identity has to work wherever people first encounter your business. We start with those places, then draw the mark and choose type and colour around them.',
    work: ['crumb-and-co', 'spin-cycle'],
    steps: [
      [
        'Start with the smallest use',
        'Bring a label, an app icon or a space on a shelf. We check what needs to be legible there and where the full name can appear.',
      ],
      [
        'Test a direction in context',
        'Compare wordmarks at real sizes, in one ink and on screen. See how a heading, a price and a paragraph sit together.',
      ],
      [
        'Hand over the system',
        'Your team gets logo variants, colour values, type guidance and editable applications for the channels agreed in the brief.',
      ],
    ],
    faq: [
      [
        'Can we keep our current logo?',
        'Yes. We can refine spacing and small-size variants while retaining the parts your customers recognise.',
      ],
      [
        'What if the print budget is tight?',
        'We can start with one-colour artwork and standard packaging. The Crumb & Co. study shows how one seal can work across several box sizes.',
      ],
    ],
  },
  websites: {
    title: 'Website design & development',
    headline: 'From a first visit to a useful enquiry.',
    intro:
      'We design and build websites for businesses selling a product, a place or a service. We plan the pages, write the interface copy and build an editing workflow your team can use.',
    work: ['casa-sole', 'forma-75'],
    steps: [
      [
        'Map one real journey',
        'For a hospitality site, a visitor might compare properties, check the location and ask about dates. We use that journey to plan the navigation and the content each page needs.',
      ],
      [
        'Prototype before building',
        'We test navigation, layouts and product interactions on narrow screens. Motion earns its place when it explains a feature or preserves context.',
      ],
      [
        'Launch and hand over',
        'We connect your content system, test forms, check page speed, map redirects and show your team how to update the site.',
      ],
    ],
    faq: [
      [
        'Can you redesign a live website?',
        'Yes. We inventory the current pages, preserve useful URLs and test the replacement before switching traffic.',
      ],
      [
        'Can our team add pages after launch?',
        'Yes. We build reusable page layouts and show your team how to publish a new location, project or service with its own search preview.',
      ],
    ],
  },
  'content-motion': {
    title: 'Motion design & product films',
    headline: 'Show the part that moves.',
    intro:
      'Some product details are difficult to explain in a still. We build short films, interactive sequences and launch edits around the moment a feature becomes clear.',
    work: ['casa-sole', 'forma-75'],
    steps: [
      [
        'Select the shot',
        'Choose the action, viewing distance and format. An architectural walkthrough needs different pacing from a six-second product loop.',
      ],
      [
        'Block the movement',
        'We review camera paths and timings with low-resolution previews before committing to textures, lighting and final renders.',
      ],
      [
        'Deliver for each screen',
        'We prepare the agreed crops, posters and compressed files, including a still alternative for web placements.',
      ],
    ],
    faq: [
      [
        'Can we start with a CAD file?',
        'Send the file format and a sample view. We check what can be reused and estimate any modelling and material work.',
      ],
      [
        'Can a film also run on the website?',
        'Yes. We prepare a lighter web version and a poster so the film can load when a visitor chooses to play it.',
      ],
    ],
  },
  'product-launches': {
    title: 'Product launch websites & campaigns',
    headline: 'Give the launch one clear action.',
    intro:
      'Whether you need a waitlist, a first order or a download, we shape the page, product demonstration and campaign assets around the same decision.',
    work: ['forma-75', 'korr'],
    steps: [
      [
        'Set the release scope',
        'We pin down the release date, audience and what someone should do once they understand the product.',
      ],
      [
        'Build the demonstration',
        'We bring product UI, motion and copy together in a working page. The main action stays available to visitors who skip the demonstration.',
      ],
      [
        'Rehearse the handoff',
        'We check mobile layouts, analytics events and confirmation states. We also plan the change from early access to general availability.',
      ],
    ],
    faq: [
      [
        'What if the product is still in development?',
        'We can publish a waitlist first and prepare the release experience around approved screenshots or a stable demo.',
      ],
      [
        'Can we use an existing brand?',
        'Yes. We use your guidelines and agree any additions needed for the campaign before production.',
      ],
    ],
  },
  'software-automation': {
    title: 'Custom software, dashboards & automation',
    headline: 'From a daily task to a working tool.',
    intro:
      'We build dashboards, APIs and automation for teams handling payments, orders and recurring work. The design starts with the decision an operator has to make.',
    work: ['closexpay-dashboard', 'closexpay-invoicing', 'finmatrix-dashboard'],
    steps: [
      [
        'Trace a real exception',
        'Walk us through an unpaid invoice or a delayed payout. We map the records, permissions and decisions needed to resolve it.',
      ],
      [
        'Connect interface and API',
        'We build the tables, filters and actions alongside the underlying data model. Access rules are enforced on the server.',
      ],
      [
        'Test recovery',
        'We check what happens if a request times out, a webhook arrives twice or a user lacks permission. The handover covers deployment and support.',
      ],
    ],
    faq: [
      [
        'Can you connect an existing backend?',
        'Yes. We review the API contract and sample responses, then agree which changes belong in the interface and which belong on the server.',
      ],
      [
        'Can you work to a short deadline?',
        'We identify a first workflow, agree acceptance criteria and separate the initial release from the rest of the backlog.',
      ],
    ],
  },
  partnerships: {
    title: 'Website maintenance & development support',
    headline: 'Keep improving after launch.',
    intro:
      'When a site is already live, small changes can affect real customers. We help teams maintain releases, improve slow journeys and design the next feature.',
    work: ['korr', 'closexpay-dashboard'],
    steps: [
      [
        'Review the live product',
        'We look at the code, current deployments and customer feedback. Together we choose a short list of changes with clear owners.',
      ],
      [
        'Work in small releases',
        'We agree priorities and review each change in a preview. Critical fixes and planned features follow separate release paths.',
      ],
      [
        'Check the result',
        'We revisit the original issue after release, document changes and use what we learn to plan the next cycle.',
      ],
    ],
    faq: [
      [
        'Can you take over an existing site?',
        'We start with a technical review of hosting, source access, dependencies and deployment steps before taking responsibility for updates.',
      ],
      [
        'What is included each month?',
        'We agree a maintenance scope, availability and a feature budget around your release schedule. Each cycle includes a record of completed changes.',
      ],
    ],
  },
};
const specialist = [
  {
    slug: 'dashboard-design',
    service: 'software-automation',
    title: 'SaaS dashboard design & development',
    headline: 'Find the exception in a thousand rows.',
    description:
      'Dashboard design and development for SaaS and payments teams, from role-based access to transaction search, filters and reconciliation.',
    intro:
      'An operator on a busy shift needs to know which record needs attention and what to do next. We design merchant and admin dashboards around those decisions.',
    work: ['finmatrix-dashboard', 'closexpay-dashboard', 'closexpay-invoicing'],
    items: [
      'Workflow mapping',
      'Admin and merchant views',
      'Tables and filters',
      'Charts and reporting',
      'Role-based access',
      'API integration',
    ],
    steps: [
      [
        'Identify the decision',
        'For each role, we list what it needs to see, which records it can change and what happens after an action.',
      ],
      [
        'Design with difficult data',
        'Long names, mixed currencies, empty accounts and delayed responses test a layout better than a perfect sample table.',
      ],
      [
        'Verify against the source',
        'We connect the interface to the agreed endpoints and test totals, pagination and permissions with representative records.',
      ],
    ],
    faq: [
      [
        'Do you work with confidential data?',
        'We can prototype with synthetic records and review sensitive workflows in an agreed environment. The finance studies here use demo data.',
      ],
      [
        'Can the same platform support multiple roles?',
        'Yes. We map permissions separately from navigation, and check at the API level that each role can only access authorised records.',
      ],
    ],
  },
  {
    slug: 'interactive-websites',
    service: 'websites',
    title: 'Interactive websites & 3D development',
    headline: 'Let visitors try the product.',
    description:
      'Interactive website design with WebGL, Three.js, product configurators and scroll-linked animation for architecture and product teams.',
    intro:
      'A visitor can walk through a space or take a product apart in the browser. We build the interaction around what they need to understand before they enquire.',
    work: ['casa-sole', 'forma-75'],
    items: [
      'Interaction storyboard',
      '3D asset preparation',
      'WebGL and Three.js',
      'Scroll choreography',
      'Touch and keyboard controls',
      'Reduced motion alternatives',
    ],
    steps: [
      [
        'Choose a point of view',
        'We map the route through a building or the sequence of parts inside a product, then decide where the visitor needs control.',
      ],
      [
        'Test the heaviest scene',
        'An early mobile prototype helps us choose between a live model, a pre-rendered sequence and a still image.',
      ],
      [
        'Build the alternate route',
        'We pair the scene with ordinary links and readable product details so customers can proceed if motion is reduced or WebGL is unavailable.',
      ],
    ],
    faq: [
      [
        'Will it work on a phone?',
        'We test touch targets and camera movement separately from desktop, with a simpler scene where necessary.',
      ],
      [
        'Do we need an existing model?',
        'No. We can scope modelling from drawings or adapt an existing asset once we inspect its detail and materials.',
      ],
    ],
  },
  {
    slug: 'ecommerce',
    service: 'websites',
    title: 'E-commerce design & development',
    headline: 'Make the right product easy to choose.',
    description:
      'Online store design, product configurators, catalogue management and checkout development for independent brands.',
    intro:
      'From a bakery catalogue to a configurable keyboard, the details that matter at checkout belong on the product page. We connect those choices to how the business manages orders.',
    work: ['forma-75', 'crumb-and-co'],
    items: [
      'Catalogue architecture',
      'Product detail pages',
      'Variants and availability',
      'Cart and checkout',
      'Order notifications',
      'Store management',
    ],
    steps: [
      [
        'Map the catalogue',
        'We group products by how people shop and decide which options affect price, stock or preparation time.',
      ],
      [
        'Make choices visible',
        'A selected finish, custom order date or sold-out variant should be clear on the product page and stay clear in the basket.',
      ],
      [
        'Rehearse an order',
        'We test successful and failed payments, confirmation messages and the steps staff take to fulfil or cancel an order.',
      ],
    ],
    faq: [
      [
        'Can some products require a quote?',
        'Yes. Standard items can use checkout while custom items gather the details needed for an estimate.',
      ],
      [
        'Can you work with our current store?',
        'We inspect the existing platform and integrations before recommending a theme update, a custom storefront or a migration.',
      ],
    ],
  },
] satisfies Array<
  Omit<(typeof details)[string], 'title'> & {
    title: string;
    service: string;
    slug: string;
    description: string;
    items: string[];
  }
>;
export const offerings = [
  ...services.map((s) => ({ ...s, ...details[s.slug], need: s.title })),
  ...specialist.map((item) => ({
    ...item,
    need: services.find((s) => s.slug === item.service)!.title,
    action: 'Discuss a project',
  })),
];
