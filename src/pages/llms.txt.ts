import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '../config/site';
import { landingPages } from '../data/landing';

export const GET: APIRoute = async () => {
  const { contact, offer, guarantee, care } = site;
  const guides = await getCollection('guides');
  const link = (label: string, path: string, note?: string) => `- [${label}](${new URL(path, site.url).href})${note ? `: ${note}` : ''}`;
  const body = `# ${site.name}

> ${site.tagline} In person at our San Diego office or your workplace.

## Rates

- First visit: free
- Side-by-side help: $${offer.sideBySide} an hour, or ${offer.sideBySideBundle.hours} hours for $${offer.sideBySideBundle.price}
- Done-for-you setup and builds: $${offer.doneForYou} an hour
- ${offer.blockTerms} ${offer.payTerms}. ${offer.splitRule}

## ${guarantee.name}

${guarantee.fix} ${guarantee.scope} ${guarantee.session}

## Main pages

${link('Home', '/')}
${link('Fix broken AI tools and automations', '/fix')}
${link('Improve an AI setup', '/improve')}
${link('Automate daily work', '/automate')}
${link('Onsite, office, and virtual visits', '/onsite')}
${link('AI consulting and ongoing care', '/ai-consulting', care.summary)}
${link(`About ${site.owner.name} and ${site.name}`, '/about')}
${link('Book a visit', site.booking.href)}

## Services, tools, and industries

${landingPages.map((p) => link(p.label, `/${p.slug}`, p.blurb)).join('\n')}

## Guides

${guides.map((g) => link(g.data.title, `/guides/${g.id}`, g.data.description)).join('\n')}

## Areas served

${site.areas.map((a) => a.name).join(', ')}, and the rest of San Diego County.

## Contact

- Office: ${contact.streetAddress}, ${contact.locality}, ${contact.region} ${contact.postalCode} (${site.openHours}, ${site.hours.toLowerCase()})
- Phone: ${contact.phone}
- Email: ${contact.email}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
