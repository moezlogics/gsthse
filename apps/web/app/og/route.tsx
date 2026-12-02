import { ImageResponse } from 'next/og';
import { INK, LAPIS, MarkSvg, MIST, SAFFRON } from '@/lib/brand-art';

/*
 * Share images made on the fly: /og?title=Guest Houses in Lahore&sub=From Rs 3,500 / night
 * Used by the city and area pages and the site's own pages (and, without a
 * title, as the site's default image). 1200×630, cached for a day.
 */
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get('title') || 'Guest houses across Pakistan').slice(0, 90);
  const sub = (searchParams.get('sub') || 'Nightly rates, real photos — call or WhatsApp the owner. No booking fee.').slice(0, 120);
  const image = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: INK, padding: '64px 72px', color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <MarkSvg size={64} />
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
            GuestHouse<span style={{ opacity: 0.55, fontWeight: 400 }}>.com.pk</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', fontSize: title.length > 40 ? 64 : 78, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
          <div style={{ display: 'flex', fontSize: 30, color: 'rgba(255,255,255,0.78)', maxWidth: 980 }}>{sub}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', background: SAFFRON, color: INK, borderRadius: 999, padding: '10px 26px', fontSize: 26, fontWeight: 700 }}>No booking fee</div>
          <div style={{ display: 'flex', background: LAPIS, color: '#fff', borderRadius: 999, padding: '10px 26px', fontSize: 26, fontWeight: 700 }}>Call or WhatsApp the owner</div>
          <div style={{ display: 'flex', marginLeft: 'auto', fontSize: 24, color: MIST, opacity: 0.7 }}>guesthouse.com.pk</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
  image.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
  return image;
}
