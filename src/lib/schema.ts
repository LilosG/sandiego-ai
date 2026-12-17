/** Structured data. One business entity; every page references it by @id. */
import { booking } from '../config/booking';
import { site } from '../config/site';
import { toPlain } from './richtext';
import type { Crumb } from '../components/Breadcrumbs.astro';

export interface FaqItem { q: string; a: string }
export interface ArticleMeta { headline: string; published: Date; updated: Date }
interface PageInput {
  title: string;
  description: string;
  canonical: string;
  image: string;
  service?: string;
  faqs?: readonly FaqItem[];
  crumbs?: readonly Crumb[];
  article?: ArticleMeta;
  about?: boolean;
}

const businessId = `${site.url}/#business`;
const ownerId = `${site.url}/about#owner`;
const websiteId = `${site.url}/#website`;
const { contact, offer, owner } = site;

const business = (image: string) => ({
  '@type': 'ProfessionalService',
  '@id': businessId,
  name: site.name,
  url: `${site.url}/`,
  description: site.tagline,
  image,
  logo: `${site.url}/logo.png`,
  ...(contact.email && { email: contact.email }),
  ...(contact.phone && { telephone: `+1-${contact.phone}` }),
  address: {
    '@type': 'PostalAddress',
    ...(contact.streetAddress && { streetAddress: contact.streetAddress }),
    addressLocality: contact.locality,
    addressRegion: contact.region,
    ...(contact.postalCode && { postalCode: contact.postalCode }),
    addressCountry: 'US',
  },
  openingHoursSpecification: {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: booking.days.map((d) => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d]),
    opens: `${String(booking.openHour).padStart(2, '0')}:00`,
    closes: `${String(booking.closeHour).padStart(2, '0')}:00`,
  },
  areaServed: [
    { '@type': 'AdministrativeArea', name: 'San Diego County, California' },
    { '@type': 'City', name: 'San Diego' },
    ...site.areas.map((a) => ({ '@type': 'Place', name: `${a.name}, San Diego County, CA` })),
  ],
  priceRange: `$${offer.sideBySide}–$${offer.doneForYou} per hour`,
  employee: { '@id': ownerId },
  ...(site.profiles.length > 0 && { sameAs: site.profiles }),
});

const person = {
  '@type': 'Person',
  '@id': ownerId,
  name: owner.name,
  url: `${site.url}/about`,
  worksFor: { '@id': businessId },
  ...(owner.photo ? { image: new URL(owner.photo, site.url).href } : {}),
};

const offers = [
  ...([['Side-by-side help', offer.sideBySide], ['Done-for-you implementation', offer.doneForYou]] as const).map(
    ([name, price]) => ({
      '@type': 'Offer',
      name,
      priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'USD', unitCode: 'HUR' },
    }),
  ),
  {
    '@type': 'Offer',
    name: `Side-by-side help, ${offer.sideBySideBundle.hours} hours`,
    priceSpecification: { '@type': 'PriceSpecification', price: offer.sideBySideBundle.price, priceCurrency: 'USD' },
  },
];

export function pageGraph(page: PageInput): string {
  const { canonical, title, description, image, service, faqs, crumbs, article, about } = page;
  const pageId = `${canonical}#webpage`;
  const graph: Record<string, unknown>[] = [
    business(image),
    person,
    { '@type': 'WebSite', '@id': websiteId, url: `${site.url}/`, name: site.name, inLanguage: 'en-US', publisher: { '@id': businessId } },
    {
      '@type': about ? 'AboutPage' : 'WebPage',
      '@id': pageId,
      url: canonical,
      name: title,
      description,
      inLanguage: 'en-US',
      isPartOf: { '@id': websiteId },
      about: { '@id': businessId },
      ...(about && { mainEntity: { '@id': ownerId } }),
      ...(crumbs && { breadcrumb: { '@id': `${canonical}#breadcrumb` } }),
    },
  ];
  if (crumbs) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonical}#breadcrumb`,
      itemListElement: crumbs.map((c, i) => ({
        '@type': 'ListItem', position: i + 1, name: c.label, item: new URL(c.href, site.url).href,
      })),
    });
  }
  if (service) {
    graph.push({
      '@type': 'Service',
      '@id': `${canonical}#service`,
      name: service,
      serviceType: service,
      description,
      url: canonical,
      provider: { '@id': businessId },
      areaServed: { '@type': 'AdministrativeArea', name: 'San Diego County, California' },
      offers,
    });
  }
  if (article) {
    graph.push({
      '@type': 'Article',
      '@id': `${canonical}#article`,
      headline: article.headline,
      description,
      image,
      datePublished: article.published.toISOString(),
      dateModified: article.updated.toISOString(),
      author: { '@id': ownerId },
      publisher: { '@id': businessId },
      mainEntityOfPage: { '@id': pageId },
    });
  }
  if (faqs?.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonical}#faq`,
      mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: toPlain(a) } })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
