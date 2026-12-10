import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-seo";
import { getSiteName } from "@/lib/site-settings.server";

/*
 * The page's metadata lives here (it was a client component when this was
 * written). Without it the route inherited the root layout's, which is the
 * home page's title and description word for word.
 *
 * Editable from Static Pages: create a page with the slug "about" and its
 * Meta Title / Meta Description win over the fallback below.
 */
export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteName();
  return pageMetadata("about", {
    title: `About Us – Pakistan's Guest House Directory`,
    description:
      "GuestHouse.com.pk lets you see free dates and nightly prices of guest houses across Pakistan and book online; the owner confirms and you pay them directly.",
    path: "/about",
    keywords: ["guest house directory pakistan", "book guest house pakistan", "guest houses pakistan"],
  });
}

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
