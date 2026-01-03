import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/bundles/[id] - Get single bundle with products
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    const { data: bundle, error } = await (supabase as any)
      .from("bundles")
      .select(
        `
        *,
        bundle_products(
          product_id,
          display_order,
          products(id, name, slug, price, original_price, image_url, format_label)
        )
      `
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!bundle) {
      return NextResponse.json({ error: "Bundle not found" }, { status: 404 });
    }

    // Transform products
    const products =
      bundle.bundle_products
        ?.sort(
          (a: { display_order: number }, b: { display_order: number }) =>
            a.display_order - b.display_order
        )
        .map((bp: { products: unknown; product_id: string }) => bp.products) ||
      [];

    return NextResponse.json({
      bundle: {
        ...bundle,
        products,
        product_ids: products.map((p: { id: string }) => p?.id).filter(Boolean),
      },
    });
  } catch (error) {
    console.error("Error fetching bundle:", error);
    return NextResponse.json(
      { error: "Failed to fetch bundle" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/bundles/[id] - Update bundle
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    // Update bundle

    const { data: bundle, error: bundleError } = await (supabase as any)
      .from("bundles")
      .update({
        name: body.name,
        slug: body.slug,
        description: body.description,
        short_description: body.short_description,
        price: body.price,
        image_url: body.image_url,
        paddle_price_id: body.paddle_price_id,
        featured: body.featured,
        bestseller: body.bestseller,
        is_subscriber_exclusive: body.is_subscriber_exclusive,
        is_active: body.is_active,
        bonus_content: body.bonus_content,
        faq: body.faq || [],
      })
      .eq("id", id)
      .select()
      .single();

    if (bundleError) throw bundleError;

    // Update products if provided
    if (body.product_ids !== undefined) {
      // Remove existing products

      await (supabase as any)
        .from("bundle_products")
        .delete()
        .eq("bundle_id", id);

      // Add new products
      if (body.product_ids.length > 0) {
        const bundleProducts = body.product_ids.map(
          (productId: string, index: number) => ({
            bundle_id: id,
            product_id: productId,
            display_order: index,
          })
        );

        const { error: productsError } = await (supabase as any)
          .from("bundle_products")
          .insert(bundleProducts);

        if (productsError) throw productsError;
      }
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_bundle",
      targetType: "bundle",
      targetId: id,
      newValue: { name: bundle.name, price: bundle.price },
    });

    return NextResponse.json({ bundle });
  } catch (error) {
    console.error("Error updating bundle:", error);
    return NextResponse.json(
      { error: "Failed to update bundle" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/bundles/[id] - Delete bundle
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    // Delete bundle (cascade will remove bundle_products)

    const { error } = await (supabase as any)
      .from("bundles")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_bundle",
      targetType: "bundle",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting bundle:", error);
    return NextResponse.json(
      { error: "Failed to delete bundle" },
      { status: 500 }
    );
  }
}
