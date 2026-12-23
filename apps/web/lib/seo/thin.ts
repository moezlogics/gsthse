/** An area page with fewer guest houses than this needs its own text to be indexed. Mirrored in apps/api/src/seo/seo.service.ts (the sitemap). */
const THIN_AREA_BELOW = 3;

/** The sentence scripts/db/seo-fill.js puts on every area is not text of its own. */
const isGenerated = (html: string) => /<p>Compare guest houses in /.test(html);

/** Too few guest houses and nothing written about the place: kept out of the index until there is. */
export function isThinArea(total: number, html?: string | null): boolean {
  const text = String(html ?? '').trim();
  return total < THIN_AREA_BELOW && (!text || isGenerated(text));
}
