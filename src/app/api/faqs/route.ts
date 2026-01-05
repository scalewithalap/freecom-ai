import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/faqs - Public endpoint for fetching FAQs
// Supports optional category filtering via ?category=slug
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");
    const limit = searchParams.get("limit");
    const featured = searchParams.get("featured");

    const supabase = createServerSupabaseClient();

    // Build the query
    // Note: Using 'any' cast since faq tables are not in generated types yet
    let query = (supabase as any)
      .from("faqs")
      .select(
        `
        id,
        question,
        answer,
        display_order,
        is_featured,
        category:faq_categories!left(
          id,
          name,
          slug,
          icon,
          display_order
        )
      `
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    // Filter by featured if requested
    if (featured === "true") {
      query = query.eq("is_featured", true);
    }

    // Apply limit if specified
    if (limit) {
      const limitNum = parseInt(limit, 10);
      if (!isNaN(limitNum) && limitNum > 0) {
        query = query.limit(limitNum);
      }
    }

    const { data: faqs, error } = await query;

    if (error) throw error;

    // Filter by category slug if provided (post-fetch filter since we join)
    let filteredFaqs = faqs || [];
    if (categorySlug) {
      filteredFaqs = filteredFaqs.filter(
        (faq: { category?: { slug?: string } | null }) => {
          const category = faq.category;
          return category?.slug === categorySlug;
        }
      );
    }

    // Fetch all active categories for grouping
    const { data: categories } = await (supabase as any)
      .from("faq_categories")
      .select("id, name, slug, icon, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    // Group FAQs by category
    const groupedFaqs: Record<
      string,
      {
        category: {
          id: string;
          name: string;
          slug: string;
          icon: string;
        };
        faqs: typeof filteredFaqs;
      }
    > = {};

    // Initialize groups with all active categories
    (categories || []).forEach(
      (cat: { id: string; name: string; slug: string; icon: string }) => {
        groupedFaqs[cat.slug] = {
          category: {
            id: cat.id,
            name: cat.name,
            slug: cat.slug,
            icon: cat.icon || "help-circle",
          },
          faqs: [],
        };
      }
    );

    // Add uncategorized group
    groupedFaqs["uncategorized"] = {
      category: {
        id: "uncategorized",
        name: "Other",
        slug: "uncategorized",
        icon: "help-circle",
      },
      faqs: [],
    };

    // Distribute FAQs into groups
    filteredFaqs.forEach((faq: { category?: { slug?: string } | null }) => {
      const category = faq.category;
      const slug = category?.slug || "uncategorized";
      if (groupedFaqs[slug]) {
        groupedFaqs[slug].faqs.push(faq);
      } else {
        groupedFaqs["uncategorized"].faqs.push(faq);
      }
    });

    // Remove empty categories (except if filtering by category)
    const result = Object.values(groupedFaqs).filter(
      (group) => group.faqs.length > 0 || categorySlug === group.category.slug
    );

    return NextResponse.json({
      faqs: filteredFaqs,
      grouped: result,
      categories: categories || [],
    });
  } catch (error) {
    console.error("Error fetching FAQs:", error);
    return NextResponse.json(
      { error: "Failed to fetch FAQs" },
      { status: 500 }
    );
  }
}
