import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/bundles - List all bundles
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    // Get bundles with product counts

    const { data: bundles, error } = await (supabase as any)
      .from("bundles")
      .select(
        `
        *,
        bundle_products(
          product_id,
          display_order,
          products(id, name, price, original_price, image_url, format_label)
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Transform to include product count and total value

    const transformedBundles = bundles?.map((bundle: any) => {
      const products =
        bundle.bundle_products?.map(
          (bp: { products: unknown }) => bp.products
        ) || [];
      const totalValue = products.reduce(
        (sum: number, p: { original_price?: number; price: number }) =>
          sum + (p?.original_price || p?.price || 0),
        0
      );
      return {
        ...bundle,
        products,
        product_count: products.length,
        total_value: totalValue,
      };
    });

    return NextResponse.json({ bundles: transformedBundles });
  } catch (error) {
    console.error("Error fetching bundles:", error);
    return NextResponse.json(
      { error: "Failed to fetch bundles" },
      { status: 500 }
    );
  }
}

// POST /api/admin/bundles - Create a new bundle
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    // Validate required fields
    const { name, slug, price, product_ids } = body;
    if (!name || !slug || !price) {
      return NextResponse.json(
        { error: "Missing required fields: name, slug, price" },
        { status: 400 }
      );
    }

    // Create bundle

    const { data: bundle, error: bundleError } = await (supabase as any)
      .from("bundles")
      .insert({
        name,
        slug,
        description: body.description || "",
        short_description: body.short_description || "",
        price,
        image_url: body.image_url || null,
        paddle_price_id: body.paddle_price_id || null,
        featured: body.featured || false,
        bestseller: body.bestseller || false,
        is_subscriber_exclusive: body.is_subscriber_exclusive || false,
        is_active: body.is_active !== false,
        bonus_content: body.bonus_content || null,
        faq: body.faq || [],
      })
      .select()
      .single();

    if (bundleError) throw bundleError;

    // Add products to bundle if provided
    if (product_ids && product_ids.length > 0) {
      const bundleProducts = product_ids.map(
        (productId: string, index: number) => ({
          bundle_id: bundle.id,
          product_id: productId,
          display_order: index,
        })
      );

      const { error: productsError } = await (supabase as any)
        .from("bundle_products")
        .insert(bundleProducts);

      if (productsError) throw productsError;
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_bundle",
      targetType: "bundle",
      targetId: bundle.id,
      newValue: { name: bundle.name, slug: bundle.slug, price: bundle.price },
    });

    return NextResponse.json({ bundle }, { status: 201 });
  } catch (error) {
    console.error("Error creating bundle:", error);
    return NextResponse.json(
      { error: "Failed to create bundle" },
      { status: 500 }
    );
  }
}
