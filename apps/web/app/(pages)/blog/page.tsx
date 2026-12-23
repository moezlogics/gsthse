import type { Metadata } from 'next';
import BlogGrid from '@/components/BlogGrid';
import { serverApi } from '@/lib/server-api';
import { INDEX, NOINDEX } from '@/lib/seo/robots';

/* Served from cache; refreshed every 10 minutes and as soon as a post changes (tag "blogs"). */
export const revalidate = 600;

const META: Metadata = {
  title: { absolute: "Pakistan Travel Guides & Guest House Tips" },
  description: "Travel guides for Pakistan: where to stay in Lahore, Islamabad, Karachi, Murree and the north, what guest houses cost, and tips for booking safely.",
  alternates: { canonical: "/blog" },
  openGraph: { title: "Pakistan Travel Guides & Guest House Tips", url: "/blog", type: "website", siteName: "GuestHouse.com.pk", locale: "en_PK", images: [{ url: "/og?title=Travel%20guides%20%26%20guest%20house%20tips", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

/** Out of the index while there is nothing to read; back by itself with the first published post. */
export async function generateMetadata(): Promise<Metadata> {
  const { blogs } = await serverApi.getBlogIndex();
  return { ...META, robots: blogs && blogs.length === 0 ? NOINDEX : INDEX };
}

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://guesthouse.com.pk").replace(/\/$/, "");
const BLOG_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Blog",
  "@id": `${SITE}/blog#blog`,
  url: `${SITE}/blog`,
  name: "Pakistan Travel Guides & Guest House Tips",
  description: "Where to stay, what it costs and how to book — city guides and guest house tips for travelling in Pakistan.",
  inLanguage: "en-PK",
  isPartOf: { "@id": `${SITE}/#website` },
  publisher: { "@id": `${SITE}/#organization` },
};

export default async function BlogPage() {
  const { blogs, categories } = await serverApi.getBlogIndex();
  return (
    <div className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(BLOG_SCHEMA) }} />
      
      {/* Blog Page Header */}
      <div className="pt-8 pb-8 bg-slate-50 border-b border-border">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Travel Guides & Guest House Tips
          </h1>
          <p className="text-lg text-muted-foreground">
            Where to stay, what it costs and how to book — city guides and guest house tips for travelling in Pakistan.
          </p>
        </div>
      </div>
      
      <BlogGrid initialBlogs={blogs} initialCategories={categories} />
      
    </div>
  );
}