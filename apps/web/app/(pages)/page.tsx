import HeroSection from "@/components/HeroSection";
import FeaturedSection from "@/components/FeaturedSection";
import BlogSection from "@/components/BlogSection";
import CityStories from "@/components/CityStories";
import FAQSection from "@/components/FAQSection";
import { serverApi, getCityStories, getPlans } from "@/lib/server-api";
import HomePlans from "@/components/home/HomePlans";
import HomeHowItWorks from "@/components/home/HomeHowItWorks";
import HomeSeoContent from "@/components/home/HomeSeoContent";
import { AdZone } from "@/components/ads/AdSlot";
import { getSiteSettings } from "@/lib/site-settings.server";
import { mapBackendToFrontendProperty } from "@/lib/types/property-utils";
import { transformBlogsToPosts } from "@/lib/utils/blog-utils";
import { sortCitiesByPopularity } from "@/lib/pk";
import { listingPath } from "@/lib/search";
import { Metadata } from "next";
import { INDEX } from "@/lib/seo/robots";
import { SectionHeading } from "@/components/SectionHeading";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const title = s.seoTitle || "Book Guest Houses in Pakistan Online – No Booking Fee";
  const description =
    s.seoDescription ||
    "Guest houses in Lahore, Islamabad, Karachi, Murree and across Pakistan. See free dates and nightly rates, book online, and pay the owner directly.";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/", type: "website", siteName: "GuestHouse.com.pk", locale: "en_PK", images: [{ url: s.ogImageUrl || "/og", width: 1200, height: 630, alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [s.ogImageUrl || "/og"] },
    robots: INDEX,
  };
}

export default async function Home() {
  // Settings → General → Homepage sections.
  const settings = await getSiteSettings();
  const [citiesResult, propertiesResult, blogsResult, cityStoriesResult, plansResult, boostedResult] = await Promise.allSettled([
    serverApi.getCityNames(),
    serverApi.getProperties(`limit=${settings.homeLatestCount || 8}`),
    serverApi.getPublishedBlogs(),
    getCityStories(),
    settings.homeShowPlans ? getPlans() : Promise.resolve([]),
    // Homepage boosts (Dashboard → Billing): the "Featured guest houses" row.
    serverApi.getProperties('limit=8&boostedHome=1'),
  ]);
  const cityStories = cityStoriesResult.status === "fulfilled" ? cityStoriesResult.value : [];
  const plans = plansResult.status === "fulfilled" ? plansResult.value : [];

  if (citiesResult.status === "rejected") console.error("❌ Cities fetch failed:", citiesResult.reason?.message || citiesResult.reason);
  if (propertiesResult.status === "rejected") console.error("❌ Guest houses fetch failed:", propertiesResult.reason?.message || propertiesResult.reason);
  if (blogsResult.status === "rejected") console.error("❌ Blogs fetch failed:", blogsResult.reason?.message || blogsResult.reason);

  const citiesData: any[] = citiesResult.status === "fulfilled" ? citiesResult.value ?? [] : [];
  const propertiesData: any = propertiesResult.status === "fulfilled" ? propertiesResult.value : [];
  const blogsData: any[] = blogsResult.status === "fulfilled" ? blogsResult.value ?? [] : [];

  const backendProperties = Array.isArray(propertiesData) ? propertiesData : (propertiesData as any)?.properties ?? [];
  const transformedProperties = backendProperties
    .map((p: any) => {
      // Cards need no description — it is the bulk of each listing's data.
      try {
        return { ...mapBackendToFrontendProperty(p), description: undefined };
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const boostedRaw: any = boostedResult.status === "fulfilled" ? boostedResult.value : [];
  const boosted = (Array.isArray(boostedRaw) ? boostedRaw : boostedRaw?.properties ?? [])
    .map((p: any) => {
      try {
        return { ...mapBackendToFrontendProperty(p), description: undefined };
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  // Four cards with title and excerpt — not each article's full HTML.
  const processedBlogs = transformBlogsToPosts(blogsData)
    .slice(0, 4)
    .map((post) => ({ ...post, content: "" }));

  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://guesthouse.com.pk").replace(/\/$/, "");
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Newly listed guest houses",
    description: "The newest guest houses on GuestHouse.com.pk",
    numberOfItems: transformedProperties.length,
    itemListElement: transformedProperties.slice(0, 10).map((p: any, index: number) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${baseUrl}${listingPath(p.slug)}`,
      name: p.name,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
      <HeroSection initialCities={sortCitiesByPopularity(citiesData.map((c: any) => ({ _id: c._id, name: c.name })))} />
      {/* Ads go between the sections, wherever the admin dragged them (Settings → Ads). */}
      <AdZone page="home" at="after:hero" className="my-4" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
      {settings.homeShowCities && cityStories.length > 0 && (
        <section className="pt-5 sm:pt-8">
          <div className="container mx-auto px-3 sm:px-4">
            <SectionHeading title="Where are you headed?" description="Pick a city to see its guest houses" />
            <CityStories cities={cityStories} />
          </div>
        </section>
      )}
      <AdZone page="home" at="after:cities" className="my-4" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
      {boosted.length > 0 && <FeaturedSection initialProperties={boosted} count={8} title="Featured guest houses" description="Hand-picked stays you can book today" onlyGiven />}
      {settings.homeShowLatest && <FeaturedSection initialProperties={transformedProperties} count={settings.homeLatestCount} />}
      <AdZone page="home" at="after:latest" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
      <HomeHowItWorks />
      <AdZone page="home" at="after:how" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
      {settings.homeShowPlans && <HomePlans plans={plans} />}
      <AdZone page="home" at="after:plans" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
      {settings.homeShowBlog && <BlogSection initialPosts={processedBlogs} />}
      <AdZone page="home" at="after:blog" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
      <HomeSeoContent cities={cityStories} />
      {settings.homeShowFaq && <FAQSection />}
      <AdZone page="home" at="after:faq" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
    </>
  );
}
