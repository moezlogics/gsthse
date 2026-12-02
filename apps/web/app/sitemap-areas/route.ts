// /sitemap-areas.xml — area guest house pages (/guest-houses/<city>/<area>),
// only those with at least one guest house: empty pages are noindexed anyway.

import { getSitemapData, sitemapXml, xmlResponse, SITE_URL } from '@/lib/sitemap-data';

export async function GET() {
  const rows: Parameters<typeof sitemapXml>[0] = [];
  try {
    const data = await getSitemapData();
    for (const a of data.archives) {
      if (a.depth !== 3) continue;
      rows.push({ loc: `${SITE_URL}${a.path}`, lastmod: a.lastmod, changefreq: 'daily', priority: '0.7' });
    }
  } catch (err) {
    console.error('[sitemap-areas]', err);
  }
  return xmlResponse(sitemapXml(rows));
}
