import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-seo";

/* Editable from Static Pages under the slug "packages". */
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("packages", {
    title: "List Your Guest House – Plans & Pricing for Owners",
    description:
      "List your guest house free, or choose a plan for more listings, featured placement and the Verified badge. Guests call you directly — no commission.",
    path: "/packages",
    keywords: [
      "list guest house pakistan",
      "guest house listing plans",
      "advertise guest house"
    ],
  });
}

export default function PackagesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
