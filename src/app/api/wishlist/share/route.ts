import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { nanoid } from "nanoid";

// POST /api/wishlist/share - Generate a shareable wishlist link
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const body = await req.json();
    const { productIds, title } = body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json(
        { error: "No products to share" },
        { status: 400 }
      );
    }

    // Generate unique share code
    const shareCode = nanoid(10);

    // Calculate expiry (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("shareable_wishlists")
      .insert({
        user_id: userId,
        share_code: shareCode,
        product_ids: productIds,
        title: title || "My Wishlist",
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating shareable wishlist:", error);
      return NextResponse.json(
        { error: "Failed to create share link" },
        { status: 500 }
      );
    }

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || ""}/wishlist/${shareCode}`;

    return NextResponse.json({
      shareCode,
      shareUrl,
      expiresAt: expiresAt.toISOString(),
      wishlist: data,
    });
  } catch (error) {
    console.error("Error sharing wishlist:", error);
    return NextResponse.json(
      { error: "Failed to share wishlist" },
      { status: 500 }
    );
  }
}

// GET /api/wishlist/share?code=XXX - Get shared wishlist by code
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const shareCode = searchParams.get("code");

    if (!shareCode) {
      return NextResponse.json(
        { error: "Share code required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get the shareable wishlist
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: wishlist, error: wishlistError } = await (supabase as any)
      .from("shareable_wishlists")
      .select("*")
      .eq("share_code", shareCode)
      .single();

    if (wishlistError || !wishlist) {
      return NextResponse.json(
        { error: "Wishlist not found" },
        { status: 404 }
      );
    }

    // Check if expired
    if (wishlist.expires_at && new Date(wishlist.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "This wishlist link has expired" },
        { status: 410 }
      );
    }

    // Increment view count
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from("shareable_wishlists")
      .update({ views: (wishlist.views || 0) + 1 })
      .eq("id", wishlist.id);

    // Fetch product details
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: products, error: productsError } = await (supabase as any)
      .from("products")
      .select(
        "id, slug, name, short_description, price, original_price, image_url, category, category_label, format, format_label"
      )
      .in("id", wishlist.product_ids)
      .eq("is_active", true);

    if (productsError) {
      console.error("Error fetching products:", productsError);
    }

    return NextResponse.json({
      wishlist: {
        ...wishlist,
        products: products || [],
      },
    });
  } catch (error) {
    console.error("Error fetching shared wishlist:", error);
    return NextResponse.json(
      { error: "Failed to fetch wishlist" },
      { status: 500 }
    );
  }
}
