import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { clerkClient } from "@clerk/nextjs/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/orders/[id] - Get single order with items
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

    // Fetch order with items
    const { data: order, error } = await (supabase as any)
      .from("orders")
      .select(
        `
        *,
        order_items (*)
      `
      )
      .eq("id", id)
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    console.log("Order data from DB:", {
      id: order.id,
      order_id: order.order_id,
      customer_id: order.customer_id,
      buyer_email: order.buyer_email,
      discount_code: order.discount_code,
    });

    // Fetch product details for each order item
    const itemsWithProducts = await Promise.all(
      (order.order_items || []).map(async (item: Record<string, unknown>) => {
        const { data: product } = await (supabase as any)
          .from("products")
          .select(
            "id, name, slug, image_url, short_description, category, format"
          )
          .eq("id", item.product_id)
          .single();

        return {
          ...item,
          product: product || null,
        };
      })
    );

    // Fetch customer data separately if customer_id exists
    let customer = null;

    console.log("Order customer lookup:", {
      customer_id: order.customer_id,
      buyer_email: order.buyer_email,
    });

    if (order.customer_id) {
      const { data: customerData, error: customerError } = await (
        supabase as any
      )
        .from("customers")
        .select("id, email, clerk_id, created_at")
        .eq("id", order.customer_id)
        .single();

      console.log("Customer query result:", {
        customerData,
        error: customerError?.message,
      });

      // Count customer's total orders
      if (customerData) {
        const { count } = await (supabase as any)
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("customer_id", order.customer_id);

        // Fetch name and avatar from Clerk if clerk_id exists
        let clerkUser = null;
        if (customerData.clerk_id) {
          try {
            const clerk = await clerkClient();
            clerkUser = await clerk.users.getUser(customerData.clerk_id);
          } catch (clerkError) {
            console.error("Error fetching Clerk user:", clerkError);
          }
        }

        customer = {
          ...customerData,
          first_name: clerkUser?.firstName || null,
          last_name: clerkUser?.lastName || null,
          avatar_url: clerkUser?.imageUrl || null,
          total_orders: count || 0,
        };
        console.log("Customer data found:", customer);
      } else {
        console.log("No customer found for customer_id:", order.customer_id);
      }
    } else if (order.buyer_email) {
      // Fallback: Try to find customer by buyer_email if customer_id is null
      const { data: customerData } = await (supabase as any)
        .from("customers")
        .select("id, email, clerk_id, created_at")
        .eq("email", order.buyer_email)
        .single();

      if (customerData) {
        // Count customer's total orders
        const { count } = await (supabase as any)
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("customer_id", customerData.id);

        customer = {
          ...customerData,
          total_orders: count || 0,
        };

        // Update the order with the customer_id for future lookups
        await (supabase as any)
          .from("orders")
          .update({ customer_id: customerData.id })
          .eq("id", order.id);

        console.log("Linked order to customer by email:", customerData.id);
      }
    }

    return NextResponse.json({
      order: {
        ...order,
        order_items: itemsWithProducts,
        customer,
      },
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/orders/[id] - Update order status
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

    const updateData: Record<string, unknown> = {};

    if (body.status) {
      updateData.status = body.status;
    }
    if (body.paddle_transaction_id) {
      updateData.paddle_transaction_id = body.paddle_transaction_id;
    }

    const { data: order, error } = await (supabase as any)
      .from("orders")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_order",
      targetType: "order",
      targetId: id,
      newValue: updateData,
    });

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Error updating order:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
