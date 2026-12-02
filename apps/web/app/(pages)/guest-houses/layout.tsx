import ArchiveSearchBar from "@/components/search/ArchiveSearchBar";
import { Suspense } from "react";

/*
 * The search above every results page. Each page under /guest-houses writes
 * its own title, description and canonical (see [[...segments]]/page.tsx).
 */
export default function GuestHousesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="h-[60px] border-b border-slate-200 bg-white" />}>
        <ArchiveSearchBar />
      </Suspense>
      {children}
    </>
  );
}
