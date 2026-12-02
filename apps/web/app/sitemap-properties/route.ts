// /sitemap-properties.xml — every live guest house at /guest-house/<slug>,
// with its main photo.

import { getSitemapData, sitemapXml, xmlResponse, SITE_URL } from '@/lib/sitemap-data';

export async function GET() {
  const rows: Parameters<typeof sitemapXml>[0] = [];
  try {
    const data = await getSitemapData();
    for (const l of data.listings.slice(0, 49000)) {
      rows.push({ loc: `${SITE_URL}/guest-house/${l.slug}`, lastmod: l.lastmod, changefreq: 'weekly', priority: '0.7', image: l.image, imageTitle: l.title });
    }
  } catch (err) {
    console.error('[sitemap-properties]', err);
  }
  return xmlResponse(sitemapXml(rows));
}
