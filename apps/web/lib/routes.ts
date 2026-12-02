/**
 * /guest-house/<slug> is a listing page; /guest-houses/... are the results.
 *
 * Used by the header and the tab bar: on phones a listing opens full-bleed,
 * photo to the top edge, the way travel and classifieds apps do it.
 */
export function isPropertyDetail(pathname: string): boolean {
  return /^\/guest-house\/[^/]+\/?$/.test(pathname);
}
