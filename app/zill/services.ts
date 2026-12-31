export const services = [
  {
    slug: 'brand-identity',
    title: 'Brand identity',
    example: 'crumb-and-co',
    description:
      'We give your brand a recognisable look, from the mark on your packaging to the type on your website.',
    items: [
      'Logo design',
      'Visual identity systems',
      'Colour & typography',
      'Brand guidelines',
      'Marketing materials',
      'Brand refreshes',
    ],
    action: 'Discuss your brand',
  },
  {
    slug: 'websites',
    title: 'Websites & e-commerce',
    example: 'forma-75',
    description:
      'We design and build sites that help people explore your work, book a visit or buy a product.',
    items: [
      'Business websites',
      'Landing pages',
      'Online stores',
      'Portfolio websites',
      'Website redesigns',
      'Bookings & enquiries',
    ],
    action: 'Discuss a website',
  },
  {
    slug: 'content-motion',
    title: 'Content & motion',
    example: 'casa-sole',
    description:
      'We turn what makes your product useful into films, animations and social content that show it in action.',
    items: [
      'Product advertising',
      'Promotional films',
      'Social graphics',
      'Reels & short edits',
      'Motion graphics',
      'Product demos',
    ],
    action: 'Plan a production',
  },
  {
    slug: 'product-launches',
    title: 'Product launches',
    description:
      'We bring your product, website and launch campaign together so people can see how it works and sign up on day one.',
    items: [
      'Launch websites',
      'Product UI refinement',
      'Launch films & demos',
      'Campaign artwork',
      'Waitlists & signups',
      'Analytics & deployment',
    ],
    action: 'Plan your launch',
  },
  {
    slug: 'software-automation',
    title: 'Software & automation',
    example: 'korr',
    description:
      'We connect the tools you already use and build software around the way you work, from the first enquiry to the final invoice.',
    items: [
      'Custom web apps',
      'Inventory & orders',
      'Customer management',
      'Quotes & invoicing',
      'WhatsApp integrations',
      'Workflow & AI automation',
    ],
    action: 'Discuss a workflow',
  },
  {
    slug: 'partnerships',
    title: 'Ongoing partnerships',
    description:
      'After launch, we work alongside your team to keep your site running, add features and produce fresh creative work.',
    items: [
      'Website maintenance',
      'Software updates',
      'Features & integrations',
      'Performance tuning',
      'Monthly content',
      'Design & development',
    ],
    action: 'Discuss ongoing support',
  },
];

export const serviceNames = services.map(service => service.title);
