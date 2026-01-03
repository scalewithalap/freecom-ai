import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/products - List all products
export async function GET(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const active = searchParams.get("active");

    let query = supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (category) {
      query = query.eq("category", category);
    }
    if (active !== null) {
      query = query.eq("is_active", active === "true");
    }

    const { data: products, error } = await query;

    if (error) throw error;

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// POST /api/admin/products - Create a new product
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
    const { name, slug, price, category, format } = body;
    if (!name || !slug || !price || !category || !format) {
      return NextResponse.json(
        {
          error: "Missing required fields: name, slug, price, category, format",
        },
        { status: 400 }
      );
    }

    // Create product
    const { data: product, error } = await supabase
      .from("products")
      .insert({
        name,
        slug,
        description: body.description || "",
        short_description: body.short_description || "",
        price,
        original_price: body.original_price || null,
        paddle_price_id: body.paddle_price_id || null,
        category,
        category_label: body.category_label || category,
        format,
        format_label: body.format_label || format,
        image_url: body.image_url || null,
        gallery_images: body.gallery_images || [],
        video_url: body.video_url || null,
        download_url: body.download_url || null,
        featured: body.featured || false,
        bestseller: body.bestseller || false,
        is_subscriber_exclusive: body.is_subscriber_exclusive || false,
        is_active: body.is_active !== false,
        specs: body.specs || [],
        features: body.features || [],
        what_you_get: body.what_you_get || [],
        faq: body.faq || [],
      })
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_product",
      targetType: "product",
      targetId: product.id,
      newValue: {
        name: product.name,
        slug: product.slug,
        price: product.price,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Error creating product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
