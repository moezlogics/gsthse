// /sitemap-pages.xml — the site's own pages, then every city's guest house
// page that has at least one guest house (area pages are in sitemap-areas).

import { getSitemapData, sitemapXml, xmlResponse, SITE_URL } from '@/lib/sitemap-data';

const STATIC_PAGES = [
  { url: '/',               priority: '1.0', changefreq: 'daily'   },
  { url: '/guest-houses',   priority: '0.9', changefreq: 'daily'   },
  { url: '/blog',           priority: '0.7', changefreq: 'daily'   },
  { url: '/packages',       priority: '0.5', changefreq: 'weekly'  },
  { url: '/about',          priority: '0.5', changefreq: 'monthly' },
  { url: '/contact',        priority: '0.4', changefreq: 'monthly' },
  { url: '/safety-tips',    priority: '0.5', changefreq: 'monthly' },
  { url: '/listing-policy', priority: '0.3', changefreq: 'yearly'  },
  { url: '/privacy-policy', priority: '0.2', changefreq: 'yearly'  },
  { url: '/terms',          priority: '0.2', changefreq: 'yearly'  },
  { url: '/cookie-policy',  priority: '0.2', changefreq: 'yearly'  },
  { url: '/refund-policy',  priority: '0.2', changefreq: 'yearly'  },
  { url: '/disclaimer',     priority: '0.2', changefreq: 'yearly'  },
];

export async function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const rows: Parameters<typeof sitemapXml>[0] = STATIC_PAGES.map((p) => ({ loc: `${SITE_URL}${p.url}`, lastmod: today, changefreq: p.changefreq, priority: p.priority }));
  try {
    const data = await getSitemapData();
    for (const a of data.archives) {
      if (a.depth !== 2) continue; // /guest-houses/<city>
      rows.push({ loc: `${SITE_URL}${a.path}`, lastmod: a.lastmod, changefreq: 'daily', priority: '0.8' });
    }
  } catch (err) {
    console.error('[sitemap-pages]', err);
  }
  return xmlResponse(sitemapXml(rows));
}
