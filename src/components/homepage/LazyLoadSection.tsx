"use client";

import { Suspense, lazy, ComponentType, ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface LazyLoadSectionProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Default loading skeleton for lazy-loaded sections
 */
function SectionSkeleton() {
  return (
    <div className="py-20 md:py-28 flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin mx-auto mb-4" />
        <p className="text-sm text-gray-400">Loading...</p>
      </div>
    </div>
  );
}

/**
 * LazyLoadSection - Wrapper component with loading state
 */
export function LazyLoadSection({ children, fallback }: LazyLoadSectionProps) {
  return (
    <Suspense fallback={fallback || <SectionSkeleton />}>{children}</Suspense>
  );
}

/**
 * createLazySection - Factory function to create lazy-loaded section components
 * @param importFn - Dynamic import function for the component
 * @param exportName - Name of the named export to use (optional)
 */
export function createLazySection<P extends object>(
  importFn: () => Promise<
    { default: ComponentType<P> } | Record<string, ComponentType<P>>
  >,
  exportName?: string
) {
  const LazyComponent = lazy(async () => {
    const importedModule = await importFn();
    if (exportName && exportName in importedModule) {
      return {
        default: (importedModule as Record<string, ComponentType<P>>)[
          exportName
        ],
      };
    }
    return importedModule as { default: ComponentType<P> };
  });

  return function LazySection(props: P) {
    return (
      <Suspense fallback={<SectionSkeleton />}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}

// Pre-created lazy sections for homepage
export const LazyTestimonialSlider = createLazySection(
  () => import("./TestimonialSlider"),
  "TestimonialSlider"
);

export const LazyPricingSection = createLazySection(
  () => import("./PricingSection"),
  "PricingSection"
);

export const LazyCompetitorComparison = createLazySection(
  () => import("./CompetitorComparison"),
  "CompetitorComparison"
);

export const LazyFAQSection = createLazySection(
  () => import("./FAQSection"),
  "FAQSection"
);

export const LazyNewsletterCapture = createLazySection(
  () => import("./NewsletterCapture"),
  "NewsletterCapture"
);

export const LazyBundleShowcase = createLazySection(
  () => import("./BundleShowcase"),
  "BundleShowcase"
);

export const LazyBlogHighlights = createLazySection(
  () => import("./BlogHighlights"),
  "BlogHighlights"
);

export const LazyFeaturedProducts = createLazySection(
  () => import("./FeaturedProducts"),
  "FeaturedProducts"
);

export const LazyTrustIndicators = createLazySection(
  () => import("./TrustIndicators"),
  "TrustIndicators"
);
