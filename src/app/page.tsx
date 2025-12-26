import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HeroSection,
  FeaturesGrid,
  HowItWorks,
  // Above-fold components loaded normally
  // Below-fold components lazy-loaded for performance
  LazyFeaturedProducts,
  LazyBundleShowcase,
  LazyTestimonialSlider,
  LazyPricingSection,
  LazyBlogHighlights,
  LazyCompetitorComparison,
  LazyFAQSection,
  LazyTrustIndicators,
  LazyNewsletterCapture,
} from "@/components/homepage";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-white">
        {/* Above-fold sections - loaded immediately for fast LCP */}

        {/* Hero Section - Glassmorphism with gradient orbs */}
        <HeroSection />

        {/* Features Grid - 9 key benefits */}
        <FeaturesGrid />

        {/* How It Works - 4-step process */}
        <HowItWorks />

        {/* Below-fold sections - lazy-loaded for performance */}

        {/* Featured Products - Dynamic products grid */}
        <LazyFeaturedProducts />

        {/* Bundle Showcase - Featured product bundles */}
        <LazyBundleShowcase />

        {/* Testimonials - Supabase-integrated slider */}
        <LazyTestimonialSlider />

        {/* Pricing - Free vs Premium with billing toggle */}
        <LazyPricingSection />

        {/* Blog Highlights - Latest articles */}
        <LazyBlogHighlights />

        {/* Competitor Comparison - Why choose us table */}
        <LazyCompetitorComparison />

        {/* FAQ - Expandable accordion */}
        <LazyFAQSection />

        {/* Trust Indicators - Social proof stats and badges */}
        <LazyTrustIndicators />

        {/* Newsletter Capture - Email signup with incentive */}
        <LazyNewsletterCapture />
      </main>
      <Footer />
    </>
  );
}
