import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/orders/[orderId] - Get detailed order information for authenticated user
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { userId } = await auth();
    const { orderId } = await params;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get customer
    const { data: customer } = await supabase
      .from("customers")
      .select("id, email")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // First, try to get order by order_id (to check if it exists)
    const { data: orderCheck, error: checkError } = await (supabase as any)
      .from("orders")
      .select("id, order_id, customer_id")
      .eq("order_id", orderId)
      .single();

    if (checkError) {
      console.error("Order check error:", checkError);
    }

    // If order exists but customer doesn't match, check if this is an older order
    // that might have a different customer_id linking method
    const orderQuery = (supabase as any)
      .from("orders")
      .select(
        `
        id,
        order_id,
        customer_id,
        total,
        discount_code,
        status,
        created_at,
        order_items (
          id,
          product_id,
          product_name,
          price,
          download_url
        )
      `
      )
      .eq("order_id", orderId);

    // If order exists, verify access
    if (orderCheck) {
      // Allow if customer_id matches OR if order has no customer_id (legacy order)
      if (orderCheck.customer_id && orderCheck.customer_id !== customer.id) {
        console.error("Access denied: customer_id mismatch", {
          orderCustomerId: orderCheck.customer_id,
          requestCustomerId: customer.id,
        });
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }
    } else {
      // Order doesn't exist at all
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const { data: order, error: orderError } = await orderQuery.single();

    if (orderError || !order) {
      console.error(
        "Order fetch error:",
        orderError,
        "OrderId:",
        orderId,
        "CustomerId:",
        customer.id
      );
      return NextResponse.json(
        {
          error: "Order not found or access denied",
          details:
            process.env.NODE_ENV === "development"
              ? {
                  orderId,
                  customerId: customer.id,
                  orderError: orderError?.message,
                }
              : undefined,
        },
        { status: 404 }
      );
    }

    // Get product details for each item
    const productIds = (order.order_items || []).map(
      (item: { product_id: string }) => item.product_id
    );

    const { data: products } = await supabase
      .from("products")
      .select("id, name, slug, image_url, category, format")
      .in("id", productIds);

    const productMap = new Map(
      (products || []).map((p: { id: string }) => [p.id, p])
    );

    // Enrich order items with product details
    const enrichedItems = (order.order_items || []).map(
      (item: {
        id: string;
        product_id: string;
        product_name: string;
        price: string;
        download_url?: string;
      }) => {
        const product = productMap.get(item.product_id) as
          | {
              slug?: string;
              image_url?: string;
              category?: string;
              format?: string;
            }
          | undefined;
        return {
          id: item.id,
          productId: item.product_id,
          productName: item.product_name,
          price: parseFloat(item.price),
          downloadUrl: item.download_url,
          productSlug: product?.slug || "",
          productImage: product?.image_url || "",
          category: product?.category || "",
          format: product?.format || "",
        };
      }
    );

    // Calculate subtotal from items
    const calculatedSubtotal = enrichedItems.reduce(
      (sum: number, item: { price: number }) => sum + item.price,
      0
    );
    const total = parseFloat(order.total);
    const discountAmount =
      total < calculatedSubtotal ? calculatedSubtotal - total : 0;

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderId: order.order_id,
        total: total,
        subtotal: calculatedSubtotal > 0 ? calculatedSubtotal : total,
        discountCode: order.discount_code || null,
        discountAmount: discountAmount,
        status: order.status,
        createdAt: order.created_at,
        buyerEmail: customer.email,
        items: enrichedItems,
        itemCount: enrichedItems.length,
      },
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
