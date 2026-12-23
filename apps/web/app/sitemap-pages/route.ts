// /sitemap-pages.xml — the site's own pages, then every city's guest house
// page that has at least one guest house (area pages are in sitemap-areas,
// the blog in sitemap-blogs).

import { getSitemapData, latest, sitemapXml, xmlResponse, SITE_URL } from '@/lib/sitemap-data';

const STATIC_PAGES = [
  { url: '/',               priority: '1.0', changefreq: 'daily'   },
  { url: '/guest-houses',   priority: '0.9', changefreq: 'daily'   },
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
  const rows: Parameters<typeof sitemapXml>[0] = STATIC_PAGES.map((p) => ({ loc: `${SITE_URL}${p.url}`, changefreq: p.changefreq, priority: p.priority }));
  try {
    const data = await getSitemapData();
    // When each page really changed: the listing pages with their newest listing, the rest when last edited. Unknown: left out.
    const newest = latest(data.listings.map((l) => l.lastmod));
    const edited = new Map((data.pages ?? []).map((p) => [`/${p.slug}`, p.lastmod]));
    STATIC_PAGES.forEach((p, i) => {
      rows[i]!.lastmod = p.url === '/' || p.url === '/guest-houses' ? newest : p.url === '/packages' ? data.plansLastmod : edited.get(p.url);
    });
    for (const a of data.archives) {
      if (a.depth !== 2) continue; // /guest-houses/<city>
      rows.push({ loc: `${SITE_URL}${a.path}`, lastmod: a.lastmod, changefreq: 'daily', priority: '0.8' });
    }
  } catch (err) {
    console.error('[sitemap-pages]', err);
  }
  return xmlResponse(sitemapXml(rows));
}
