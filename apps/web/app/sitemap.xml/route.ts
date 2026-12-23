// /sitemap.xml — the sitemap index. Each sitemap's lastmod is the newest change
// inside it (not "now"), and the blog's is listed only once there are posts.

import { getSitemapData, latest, SITE_URL, xmlResponse } from '@/lib/sitemap-data';

export async function GET() {
  let maps: { name: string; lastmod?: string }[] = [{ name: 'pages' }, { name: 'properties' }, { name: 'areas' }];
  try {
    const d = await getSitemapData();
    const listings = latest(d.listings.map((l) => l.lastmod));
    maps = [
      { name: 'pages', lastmod: latest([listings, ...(d.pages ?? []).map((p) => p.lastmod)]) },
      { name: 'properties', lastmod: listings },
      { name: 'areas', lastmod: latest(d.archives.filter((a) => a.depth === 3).map((a) => a.lastmod)) },
      ...(d.blogs.length ? [{ name: 'blogs', lastmod: latest(d.blogs.map((b) => b.lastmod)) }] : []),
    ];
  } catch (err) {
    console.error('[sitemap]', err);
  }
  const body = maps
    .map((m) => `\n  <sitemap>\n    <loc>${SITE_URL}/sitemap-${m.name}.xml</loc>${m.lastmod ? `\n    <lastmod>${m.lastmod}</lastmod>` : ''}\n  </sitemap>`)
    .join('');
  return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}\n</sitemapindex>`);
}
