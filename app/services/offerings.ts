import { services } from '../zill/services';

const details: Record<
  string,
  {
    title: string;
    description: string;
    searchTitle?: string;
    headline: string;
    intro: string;
    work: string[];
    steps: [string, string][];
    faq: [string, string][];
  }
> = {
  'brand-identity': {
    title: 'Brand identity & logo design',
    description:
      'Logo design, typography, colour and brand guidelines for startups and established businesses, with artwork for packaging, signage and the web.',
    headline: 'From a shop sign to a 24-pixel icon.',
    intro:
      'A bakery might need a sign you can read across the street and a stamp that fits on a pastry bag. We design the logo, type and colours together and test them at both sizes.',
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
        'What will we have for launch?',
        'You get vector logos for print, web exports, colour values and a guide to using the type and artwork. If you need a website too, we can design the first page alongside the identity.',
      ],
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
    searchTitle: 'Website Design & Redesign Studio in India',
    description:
      'Website design and redesign for startups and small businesses. Our team in India works with clients worldwide on content, development, migration and launch.',
    headline: 'What brings someone to your site?',
    intro:
      'We design new websites and rebuild existing ones. For a small practice, that might mean a portfolio, a page about the team and a simple way to book a consultation.',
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
        'Yes. We check which pages bring people in, keep useful URLs and redirect any that change. You can review the new site privately while the current one stays live.',
      ],
      [
        'What affects the estimate?',
        'We look at how many different layouts you need, who will write the copy and how much content needs moving. Booking systems, payments and custom interactions are separate items in the estimate.',
      ],
      [
        'How do we work together across time zones?',
        'We agree on a time for calls that works for both teams. Between calls, you can review a working preview, leave comments and check what changed before signing off on the next stage.',
      ],
      [
        'Can our team add pages after launch?',
        'Yes. We build reusable page layouts and show your team how to publish a new location, project or service with its own search preview.',
      ],
    ],
  },
  'content-motion': {
    title: 'Motion design & product films',
    description:
      'Product demo videos, software walkthroughs and short 3D films for websites and launches. We plan the shots, animate the product and prepare each cut for its screen.',
    headline: 'Show the part that moves.',
    intro:
      'A few seconds of motion can show how a keyboard fits together or how to send a first invoice. We make product films and software demos for websites, presentations and social posts.',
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
        'What do you need for a software demo?',
        'A short recording of the task, a test account or approved screens with sample data will do. We agree on the sequence and review a rough cut together before finishing the animation.',
      ],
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
    description:
      'Launch websites for SaaS and physical products, with interactive demos, waitlist forms and campaign artwork for early access and release day.',
    headline: 'Give the launch one clear action.',
    intro:
      'Before release, a short demo can give someone a reason to join the waitlist. On launch day, we update the same page so they can start a trial, download the app or place an order.',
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
        'Test the signup',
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
    title: 'Custom software & automation',
    searchTitle: 'Custom Software & Billing Automation',
    description:
      'Custom invoicing software, recurring billing and API integrations for operations teams. Connect orders, payment records and PDF invoices in one workflow.',
    headline: 'What happens after an order comes in?',
    intro:
      'If your team copies every order into a billing tool, we can connect the two systems. We build custom software to issue invoices, schedule repeat billing and flag payments that need a closer look.',
    work: ['closexpay-dashboard', 'closexpay-invoicing', 'finmatrix-dashboard'],
    steps: [
      [
        'Trace a real exception',
        'Walk us through an unpaid invoice or a delayed payout. We map the records, permissions and decisions needed to resolve it.',
      ],
      [
        'Connect the systems',
        'We agree which system owns the customer record, where prices and taxes come from and who can approve an invoice. Then we connect the APIs and generate the PDF.',
      ],
      [
        'Test recovery',
        'We check what happens if a request times out, a webhook arrives twice or a user lacks permission. The handover covers deployment and support.',
      ],
    ],
    faq: [
      [
        'Do we need custom invoicing software?',
        'If a standard billing tool covers your tax rules and reminders, a small integration may be enough. A custom build makes sense when you need control over approvals, schedules or how invoices appear inside your product.',
      ],
      [
        'What did the CloseXPay project involve?',
        'The brief called for invoicing within a week. The platform grew to serve more than 30 merchants, with scheduled invoices, GST calculations and PDF delivery. The case study uses sample data.',
      ],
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
    description:
      'Ongoing website maintenance and development for teams with a live site. Plan monthly updates, performance fixes, integrations and new features.',
    headline: 'Keep improving after launch.',
    intro:
      'We look after live websites and software. One month that might mean fixing a slow checkout. The next, it could be adding a new booking option and showing your team how to manage it.',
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
        'What happens if something breaks?',
        'Before we start, we agree on support hours, who to contact and who can roll back a release. A broken checkout takes priority over planned design changes.',
      ],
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
    searchTitle: 'SaaS & Fintech Dashboard Design and Development',
    action: 'Discuss a dashboard',
    headline: 'Find the exception in a thousand rows.',
    description:
      'We design and build SaaS and fintech dashboards for merchants and operations teams to trace payments, reconcile settlements and investigate failed payouts.',
    intro:
      'A merchant wants to know how much they can withdraw. A support agent needs to find out why a payout failed. We design each dashboard around the questions that person has to answer.',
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
        'In FinMatrix, merchants can compare the available balance with funds awaiting settlement. In CloseXPay, an operator can check whether a failed total comes from one large payment or many small ones.',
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
        'Can our developers build the dashboard?',
        'Yes. We can hand over a prototype and component designs with loading, empty and error states, or build the interface and connect it to your APIs.',
      ],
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
    searchTitle: 'Interactive Website Design & WebGL Development',
    action: 'Discuss an interactive site',
    headline: 'Let visitors try the product.',
    description:
      'Interactive website design with WebGL, Three.js, product configurators and scroll-linked animation for architecture and product teams.',
    intro:
      'In Casa Sole, visitors walk through a gallery to explore four homes. In the Forma 75 demo, they take a keyboard apart and try different finishes. We build these experiences for the browser.',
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
        'What determines the cost of a 3D website?',
        'The biggest factors are the models you already have, the number of scenes and how much control visitors need. We can prototype one scene on a phone before you commit to the full build.',
      ],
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
    action: 'Plan an online store',
    headline: 'Make the right product easy to choose.',
    description:
      'Custom e-commerce websites for independent brands, including product configurators, stock and pricing rules, checkout and order management.',
    intro:
      'When a customer chooses a finish or a collection date, your team needs that detail on the order. We build online stores that carry those choices from the product page through checkout.',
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
  (typeof details)[string] & {
    action: string;
    service: string;
    slug: string;
    items: string[];
  }
>;
export const offerings = [
  ...services.map((s) => ({ ...s, ...details[s.slug], need: s.title })),
  ...specialist.map((item) => ({
    ...item,
    need: services.find((s) => s.slug === item.service)!.title,
  })),
];
