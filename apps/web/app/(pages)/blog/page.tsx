 //import Navbar from '@/components/NavBar';
import BlogGrid from '@/components/BlogGrid';  // ← BlogSection ki jagah BlogGrid
//import Footer from '@/components/Footer';

export const metadata = {
  title: { absolute: "Pakistan Travel Guides & Guest House Tips" },
  description: "Travel guides for Pakistan: where to stay in Lahore, Islamabad, Karachi, Murree and the north, what guest houses cost, and tips for booking safely.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div className="min-h-screen">
      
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
      
      <BlogGrid />   
      
    </div>
  );
}