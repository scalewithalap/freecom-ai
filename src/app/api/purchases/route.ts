import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get customer - eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: customer } = await (
      supabase as unknown as {
        from: (table: string) => {
          select: (query: string) => {
            eq: (
              col: string,
              val: string
            ) => {
              single: () => Promise<{ data: Record<string, unknown> | null }>;
            };
          };
        };
      }
    )
      .from("customers")
      .select("*")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      // If no customer, try to get orders directly by looking up via order_items
      return NextResponse.json({ success: true, purchases: [] });
    }

    // Get purchases for this customer
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: purchases, error: purchasesError } = await (supabase as any)
      .from("purchases")
      .select("*")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });

    if (purchasesError) {
      console.error("Error fetching purchases:", purchasesError);
      // Fall back to order_items approach
    }

    // If we have purchases, enrich them with order item details
    if (purchases && purchases.length > 0) {
      const purchaseData = await Promise.all(
        purchases.map(async (purchase: Record<string, unknown>) => {
          // Get order item for this purchase
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data: orderItem } = await (supabase as any)
            .from("order_items")
            .select("*")
            .eq("order_id", purchase.order_id)
            .eq("product_id", purchase.product_id)
            .single();

          // Get order info
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data: order } = await (supabase as any)
            .from("orders")
            .select("order_id, status, created_at")
            .eq("id", purchase.order_id)
            .single();

          // Get product info for image, slug, and description
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data: product } = await (supabase as any)
            .from("products")
            .select("slug, image_url, short_description")
            .eq("id", purchase.product_id)
            .single();

          return {
            id: purchase.id,
            productId: purchase.product_id,
            productName: orderItem?.product_name || "Product",
            productSlug: product?.slug || "",
            productImage: product?.image_url || "",
            productDescription: product?.short_description || "",
            downloadUrl: orderItem?.download_url || "",
            price: orderItem?.price || 0,
            orderId: order?.order_id || "",
            orderStatus: order?.status || "completed",
            purchasedAt: order?.created_at || purchase.created_at,
            downloadedAt: purchase.downloaded_at,
          };
        })
      );

      return NextResponse.json({
        success: true,
        purchases: purchaseData,
      });
    }

    // Fallback: Get orders directly for this customer and extract items
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: orders } = await (supabase as any)
      .from("orders")
      .select("*, order_items(*)")
      .eq("customer_id", customer.id)
      .eq("status", "completed")
      .order("created_at", { ascending: false });

    if (orders && orders.length > 0) {
      const purchaseData = orders.flatMap((order: Record<string, unknown>) => {
        const items = (order.order_items as Record<string, unknown>[]) || [];
        return items.map((item) => ({
          id: `${order.id}-${item.product_id}`,
          productId: item.product_id,
          productName: item.product_name || "Product",
          downloadUrl: item.download_url || "",
          price: item.price || 0,
          orderId: order.order_id,
          orderStatus: order.status,
          purchasedAt: order.created_at,
          downloadedAt: null,
        }));
      });

      return NextResponse.json({
        success: true,
        purchases: purchaseData,
      });
    }

    return NextResponse.json({ success: true, purchases: [] });
  } catch (error) {
    console.error("Error fetching purchases:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
