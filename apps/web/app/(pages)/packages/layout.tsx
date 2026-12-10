import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-seo";
import { getPlans } from "@/lib/server-api";

/* Editable from Static Pages under the slug "packages". */
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("packages", {
    title: "List Your Guest House – Plans & Pricing for Owners",
    description:
      "List your guest house free, or choose a plan for more listings, featured placement and the Verified badge. Commission only on completed stays, and none on Business and Group.",
    path: "/packages",
    keywords: [
      "list guest house pakistan",
      "guest house listing plans",
      "advertise guest house"
    ],
  });
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://guesthouse.com.pk").replace(/\/$/, "");

/* The plans as a Service with one Offer each — what owners pay for listing. */
export default async function PackagesLayout({ children }: { children: React.ReactNode }) {
  const plans = await getPlans().catch(() => []);
  const schema = plans.length
    ? {
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${SITE}/packages#service`,
        name: "Guest house listing on GuestHouse.com.pk",
        serviceType: "Online guest house listing",
        url: `${SITE}/packages`,
        areaServed: { "@type": "Country", name: "Pakistan" },
        provider: { "@id": `${SITE}/#organization` },
        offers: plans.map((p) => ({
          "@type": "Offer",
          name: `${p.name} plan`,
          ...(p.description ? { description: p.description } : {}),
          price: String(Number(p.price) || 0),
          priceCurrency: "PKR",
          url: `${SITE}/packages`,
          availability: "https://schema.org/InStock",
          ...(Number(p.duration) > 0 ? { eligibleDuration: { "@type": "QuantitativeValue", value: Number(p.duration), unitCode: "DAY" } } : {}),
        })),
      }
    : null;
  return (
    <>
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />}
      {children}
    </>
  );
}
