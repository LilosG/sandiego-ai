import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '../config/site';
import { landingPages } from '../data/landing';

export const GET: APIRoute = async () => {
  const guides = await getCollection('guides');
  const pages: { path: string; lastmod?: Date }[] = [
    ...new Set(['/', ...site.nav.map((l) => l.href), ...landingPages.map((p) => `/${p.slug}`), site.booking.href, '/about', '/privacy']),
  ].map((path) => ({ path }));
  // Only guides carry a real revision date, so only guides report lastmod.
  pages.push(...guides.map((g) => ({ path: `/guides/${g.id}`, lastmod: g.data.updated })));
  const urls = pages.map(({ path, lastmod }) =>
    `  <url><loc>${new URL(path, site.url).href}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
