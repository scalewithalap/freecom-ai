/**
 * JSON-LD Structured Data Components
 *
 * Provides SEO-optimized structured data for Google rich snippets.
 * Includes Organization, Product, BreadcrumbList, and WebSite schemas.
 */

import Script from "next/script";

// Site configuration for consistent data
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
const SITE_NAME = "Zero Headache";

/**
 * Organization Schema
 * Displays company information in knowledge panels
 */
interface OrganizationSchemaProps {
  name?: string;
  url?: string;
  logo?: string;
  sameAs?: string[];
}

export function OrganizationSchema({
  name = SITE_NAME,
  url = SITE_URL,
  logo = `${SITE_URL}/Logo.png`,
  sameAs = [
    "https://www.facebook.com/zeroheadache.co",
    "https://www.instagram.com/zeroheadache.co",
    "https://www.threads.com/@zeroheadache.co",
  ],
}: OrganizationSchemaProps = {}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    url,
    logo: {
      "@type": "ImageObject",
      url: logo,
      width: 512,
      height: 512,
    },
    sameAs,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "contact@zeroheadache.co",
      availableLanguage: "English",
    },
  };

  return (
    <Script
      id="organization-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * WebSite Schema with SearchAction
 * Enables sitelinks search box in Google
 */
export function WebSiteSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "Digital products and resources for entrepreneurs who want to eliminate complexity and focus on what matters.",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <Script
      id="website-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Product Schema
 * Displays product information with price, availability, and reviews
 */
interface ProductSchemaProps {
  name: string;
  description: string;
  image: string;
  url: string;
  price: number;
  currency?: string;
  sku?: string;
  category?: string;
  rating?: number;
  reviewCount?: number;
  availability?: "InStock" | "OutOfStock" | "PreOrder";
}

export function ProductSchema({
  name,
  description,
  image,
  url,
  price,
  currency = "USD",
  sku,
  category,
  rating,
  reviewCount,
  availability = "InStock",
}: ProductSchemaProps) {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    image: image.startsWith("http") ? image : `${SITE_URL}${image}`,
    url,
    sku: sku || url.split("/").pop(),
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: currency,
      price: price.toFixed(2),
      availability: `https://schema.org/${availability}`,
      seller: {
        "@type": "Organization",
        name: SITE_NAME,
      },
      // Digital products - instant delivery
      shippingDetails: {
        "@type": "OfferShippingDetails",
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 0,
            unitCode: "MIN",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 0,
            unitCode: "MIN",
          },
        },
      },
    },
  };

  // Add category if provided
  if (category) {
    schema.category = category;
  }

  // Add aggregate rating if reviews exist
  if (rating && reviewCount && reviewCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: rating.toFixed(1),
      reviewCount: reviewCount,
      bestRating: "5",
      worstRating: "1",
    };
  }

  return (
    <Script
      id={`product-schema-${sku || name.toLowerCase().replace(/\s+/g, "-")}`}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Breadcrumb Schema
 * Shows navigation path in search results
 */
interface BreadcrumbItem {
  name: string;
  url?: string;
}

interface BreadcrumbSchemaProps {
  items: BreadcrumbItem[];
}

export function BreadcrumbSchema({ items }: BreadcrumbSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url
        ? item.url.startsWith("http")
          ? item.url
          : `${SITE_URL}${item.url}`
        : undefined,
    })),
  };

  return (
    <Script
      id="breadcrumb-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Article/Blog Post Schema
 * Optimized for blog posts with author and dates
 */
interface ArticleSchemaProps {
  headline: string;
  description: string;
  image: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  authorName?: string;
  category?: string;
  readingTime?: number;
}

export function ArticleSchema({
  headline,
  description,
  image,
  url,
  datePublished,
  dateModified,
  authorName = SITE_NAME,
  category,
  readingTime,
}: ArticleSchemaProps) {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    image: image.startsWith("http") ? image : `${SITE_URL}${image}`,
    url,
    datePublished,
    dateModified: dateModified || datePublished,
    author: {
      "@type": "Person",
      name: authorName,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/Logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
  };

  if (category) {
    schema.articleSection = category;
  }

  if (readingTime) {
    schema.timeRequired = `PT${readingTime}M`;
  }

  return (
    <Script
      id="article-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * FAQ Schema
 * For FAQ pages or product Q&A sections
 */
interface FAQItem {
  question: string;
  answer: string;
}

interface FAQSchemaProps {
  items: FAQItem[];
}

export function FAQSchema({ items }: FAQSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <Script
      id="faq-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * Bundle/Product Collection Schema
 * For bundle pages showing multiple products
 */
interface BundleSchemaProps {
  name: string;
  description: string;
  image: string;
  url: string;
  price: number;
  originalPrice?: number;
  priceValidUntil?: string; // ISO date string, e.g., "2025-01-30"
  currency?: string;
  products?: Array<{
    name: string;
    price: number;
    image?: string;
    url?: string;
  }>;
  rating?: number;
  reviewCount?: number;
}

export function BundleSchema({
  name,
  description,
  image,
  url,
  price,
  originalPrice,
  priceValidUntil,
  currency = "USD",
  products = [],
  rating,
  reviewCount,
}: BundleSchemaProps) {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    image: image.startsWith("http") ? image : `${SITE_URL}${image}`,
    url,
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: currency,
      price: price.toFixed(2),
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Organization",
        name: SITE_NAME,
      },
      // Show savings if original price exists
      ...(originalPrice &&
        originalPrice > price &&
        priceValidUntil && {
          priceValidUntil,
        }),
    },
    // Include bundle contents
    ...(products.length > 0 && {
      isAccessoryOrSparePartFor: products.map((p) => ({
        "@type": "Product",
        name: p.name,
        offers: {
          "@type": "Offer",
          price: p.price.toFixed(2),
          priceCurrency: currency,
        },
      })),
    }),
  };

  // Add aggregate rating if reviews exist
  if (rating && reviewCount && reviewCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: rating.toFixed(1),
      reviewCount: reviewCount,
      bestRating: "5",
      worstRating: "1",
    };
  }

  return (
    <Script
      id={`bundle-schema-${name.toLowerCase().replace(/\s+/g, "-")}`}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

/**
 * CollectionPage Schema
 * For shop/category pages with product listings
 */
interface CollectionPageSchemaProps {
  name: string;
  description: string;
  url: string;
  products: Array<{
    name: string;
    price: number;
    image?: string;
    url: string;
  }>;
}

export function CollectionPageSchema({
  name,
  description,
  url,
  products,
}: CollectionPageSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: products.slice(0, 10).map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: product.name,
          url: product.url.startsWith("http")
            ? product.url
            : `${SITE_URL}${product.url}`,
          image: product.image,
          offers: {
            "@type": "Offer",
            price: product.price.toFixed(2),
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
        },
      })),
    },
  };

  return (
    <Script
      id="collection-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
