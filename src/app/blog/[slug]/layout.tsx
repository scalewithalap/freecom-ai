/**
 * Blog Post Page Layout with Dynamic Metadata
 *
 * Provides dynamic metadata for blog post pages while allowing the page
 * component to be a client component.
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

interface BlogLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Generate static params for all published blog posts
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const { data: posts } = await supabase
      .from("blog_posts")
      .select("slug")
      .eq("is_published", true);

    return (posts || []).map((post) => ({
      slug: post.slug,
    }));
  } catch {
    return [];
  }
}

/**
 * Generate dynamic metadata for each blog post page
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { data: post } = await supabase
      .from("blog_posts")
      .select("*, blog_authors(*)")
      .eq("slug", slug)
      .eq("is_published", true)
      .single();

    if (!post) {
      return {
        title: `Blog Post Not Found | ${siteConfig.name}`,
        description: "The blog post you're looking for doesn't exist.",
      };
    }

    const title = post.meta_title || `${post.title} | ${siteConfig.name} Blog`;
    const description =
      post.meta_description ||
      post.excerpt ||
      `Read ${post.title} on the ${siteConfig.name} blog.`;
    const imageUrl = post.featured_image?.startsWith("http")
      ? post.featured_image
      : `${SITE_URL}${post.featured_image || "/Siteicon.png"}`;
    const authorName = post.blog_authors?.name || siteConfig.name;

    return {
      title,
      description,
      keywords: [
        ...(post.tags || []),
        ...(post.categories || []),
        "blog",
        "entrepreneur",
        "business",
      ].filter(Boolean),
      authors: [{ name: authorName }],
      openGraph: {
        title,
        description,
        type: "article",
        url: `${SITE_URL}/blog/${slug}`,
        publishedTime: post.published_at,
        authors: [authorName],
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: post.title,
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
        canonical: `${SITE_URL}/blog/${slug}`,
      },
    };
  } catch {
    return {
      title: `Blog | ${siteConfig.name}`,
      description: "Insights and resources for entrepreneurs.",
    };
  }
}

export default function BlogPostLayout({ children }: BlogLayoutProps) {
  return <>{children}</>;
}
