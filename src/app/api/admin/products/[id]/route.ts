import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CacheInvalidation } from "@/lib/cache";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/products/[id] - Get single product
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

    const { data: product, error } = await (supabase as any)
      .from("products")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/products/[id] - Update product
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

    const { data: product, error } = await (supabase as any)
      .from("products")
      .update({
        name: body.name,
        slug: body.slug,
        description: body.description,
        short_description: body.short_description,
        price: body.price,
        original_price: body.original_price,
        paddle_price_id: body.paddle_price_id,
        category: body.category,
        category_label: body.category_label,
        format: body.format,
        format_label: body.format_label,
        image_url: body.image_url,
        gallery_images: body.gallery_images || [],
        video_url: body.video_url || null,
        download_url: body.download_url,
        featured: body.featured,
        bestseller: body.bestseller,
        is_subscriber_exclusive: body.is_subscriber_exclusive,
        is_active: body.is_active,
        specs: body.specs,
        features: body.features,
        what_you_get: body.what_you_get,
        faq: body.faq,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Invalidate products cache so changes are reflected immediately
    CacheInvalidation.products();

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_product",
      targetType: "product",
      targetId: id,
      newValue: { name: product.name, price: product.price },
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Error updating product:", error);
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/products/[id] - Delete product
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

    const { error } = await (supabase as any)
      .from("products")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Invalidate products cache so deletion is reflected immediately
    CacheInvalidation.products();

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_product",
      targetType: "product",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
