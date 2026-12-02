'use client';

import { useMemo } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { parseSearch } from '@/lib/search';
import SearchPanel from './SearchPanel';

/**
 * The search above the results pages (/guest-houses/...). Reads the page's
 * own search from its address; it sits inside a Suspense boundary in the
 * layout because of useSearchParams.
 */
export default function ArchiveSearchBar() {
  const pathname = usePathname() || '';
  const params = useSearchParams();
  const current = useMemo(() => parseSearch(pathname, params), [pathname, params]);
  if (!pathname.startsWith('/guest-houses')) return null;
  return <SearchPanel variant="bar" current={current} />;
}
