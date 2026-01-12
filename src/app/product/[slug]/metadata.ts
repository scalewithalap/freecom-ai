/**
 * Product Page Metadata & SEO
 *
 * Generates dynamic metadata for product pages using static params.
 */

import type { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";
import { siteConfig } from "@/lib/site-config";

// Initialize Supabase client for metadata generation
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Generate static params for all active products
 * Enables static generation of product pages
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const { data: products } = await supabase
      .from("products")
      .select("slug")
      .eq("is_active", true);

    return (products || []).map((product) => ({
      slug: product.slug,
    }));
  } catch {
    return [];
  }
}

/**
 * Generate dynamic metadata for each product page
 * Includes OpenGraph and Twitter card data
 */
export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { data: product } = await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .single();

    if (!product) {
      return {
        title: `Product Not Found | ${siteConfig.name}`,
        description: "The product you're looking for doesn't exist.",
      };
    }

    const title = `${product.name} | ${siteConfig.name}`;
    const description =
      product.short_description ||
      product.description?.substring(0, 160) ||
      `Get ${product.name} - Premium digital product for entrepreneurs.`;
    const imageUrl = product.image_url?.startsWith("http")
      ? product.image_url
      : `${SITE_URL}${product.image_url || "/Siteicon.png"}`;

    return {
      title,
      description,
      keywords: [
        product.name,
        product.category_label || product.category,
        product.format_label || product.format,
        "digital product",
        "entrepreneur",
        "business tools",
      ].filter(Boolean),
      authors: [{ name: siteConfig.name }],
      openGraph: {
        title,
        description,
        type: "website",
        url: `${SITE_URL}/product/${slug}`,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: product.name,
          },
        ],
        siteName: siteConfig.name,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
      alternates: {
        canonical: `${SITE_URL}/product/${slug}`,
      },
    };
  } catch {
    return {
      title: `Product | ${siteConfig.name}`,
      description: "Premium digital products for entrepreneurs.",
    };
  }
}
