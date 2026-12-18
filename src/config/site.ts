/**
 * Single source of truth for business details. Edit here.
 * Blank strings are hidden on the site, so nothing fake ever renders.
 * llms.txt, the sitemap, the footer, and structured data are all generated from this file.
 */
export const site = {
  name: 'San Diego AI',
  url: 'https://sandiego-ai.com',
  tagline: 'Hands-on AI setup, repair, and automation in San Diego County.',

  analytics: {
    /** GA4 web stream. Blank disables tracking. Loaded by components/Analytics.astro in production builds only. */
    measurementId: 'G-WHPWS7Y83T',
  },

  contact: {
    phone: '858-356-2986', // Google Voice
    email: 'hello@sandiego-ai.com',
    streetAddress: '1440 Columbia St',
    postalCode: '92101',
    locality: 'San Diego',
    region: 'CA',
  },

  hours: 'By appointment',
  /** Shown next to the booking times. The rules themselves live in config/booking.ts. */
  openHours: 'Monday to Saturday, 9 AM to 6 PM',

  /** The person behind the business. Blank fields are hidden. */
  owner: {
    name: 'Mike Prickett',
    /** Path to a photo in public/, such as '/mike-prickett.jpg'. */
    photo: '',
    /** Two or three sentences of background, in Mike's words. */
    bio: '',
  },

  /** Public profile links (Google Business Profile, LinkedIn). Added to schema as sameAs. */
  profiles: ['https://www.facebook.com/profile.php?id=61597460352065'] as string[],

  offer: {
    sideBySide: 50,
    /** Side-by-side only. */
    sideBySideBundle: { hours: 2, price: 90 },
    doneForYou: 150,
    payTerms: 'Pay after the session',
    blockTerms: 'Billed in one-hour blocks.',
    /** The one exception to paying after. */
    splitRule: 'Splitting a 2-hour block across two sessions? The block is pre-paid.',
  },

  utilityStrip: ['In-person across San Diego', 'Pay after the session', '30-Day Fix Guarantee'],

  guarantee: {
    name: '30-Day Fix Guarantee',
    short: 'Pay after the session. If we cannot fix or clearly improve the problem we agreed to tackle, you do not pay for that session. If work we set up or repaired stops working properly within 30 days, we fix it at no extra charge.',
    session: 'Before we start, we agree on the problem for that session. If we cannot fix it, improve it, or leave you with a clear plan, you do not pay for that session. Diagnosis and a clear plan count as a result; guesswork does not. If you already paid, we refund that session.',
    fix: 'If something we set up or repaired stops working properly within 30 days, including from a brief vendor or model change, tell us within that window and we fix it at no extra charge. If we cannot fix it, we remove or refund the charge for that work.',
    scope: 'New workflows, major changes, ongoing monitoring, and problems caused by changed passwords, removed access, or tools you replaced after the session are new work. We will say so before billing anything.',
  },

  care: {
    name: 'Ongoing AI Care & Operations Plan',
    price: 'Custom monthly',
    summary: 'An optional monthly plan after setup, for automations your workday now depends on.',
    includes: [
      { tag: 'Watch', title: 'Proactive monitoring', text: 'We check the automations we run for you and flag failures.' },
      { tag: 'Repair', title: 'API, model, and auth drift fixes', text: 'When a vendor, model, or login change breaks a step, we fix it.' },
      { tag: 'Expand', title: 'Monthly workflow expansions', text: 'Your team’s next annoyance becomes the next workflow.' },
      { tag: 'Train', title: 'Staff Q&A and training', text: 'Questions answered and new hires brought up to speed.' },
      { tag: 'Priority', title: 'Priority onsite and remote support', text: 'Care clients go to the front of the line.' },
    ],
  },

  areas: [
    { name: 'Downtown', note: 'Law offices, finance, and professional services' },
    { name: 'Little Italy', note: 'Agencies, studios, and design firms' },
    { name: 'La Jolla / UTC', note: 'Medical practices, research, and advisors' },
    { name: 'Sorrento Valley', note: 'Founders, biotech, and software teams' },
    { name: 'Kearny Mesa', note: 'HVAC, plumbing, electrical, and trade shops' },
    { name: 'Mission Valley', note: 'Real estate, insurance, and back offices' },
    { name: 'North County', note: 'Contractors, clinics, and family businesses' },
    { name: 'Point Loma', note: 'Marine services, hospitality, and solo operators' },
  ],

  nav: [
    { label: 'Fix', href: '/fix' },
    { label: 'Improve', href: '/improve' },
    { label: 'Automate', href: '/automate' },
    { label: 'Training', href: '/ai-training' },
    { label: 'Lessons', href: '/ai-lessons' },
    { label: 'Onsite', href: '/onsite' },
    { label: 'Consulting', href: '/ai-consulting' },
    { label: 'Guides', href: '/guides' },
  ],

  booking: {
    href: '/book',
  },
} as const;
