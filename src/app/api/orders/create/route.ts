import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { orderId, items, total, email } = body;

    if (!orderId || !items || !total) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get or create customer
    let { data: customer } = await supabase
      .from("customers")
      .select("*")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      const { data: newCustomer, error: customerError } = await supabase
        .from("customers")
        .insert({ clerk_id: userId, email: email || "" })
        .select()
        .single();

      if (customerError) {
        console.error("Error creating customer:", customerError);
        return NextResponse.json(
          { error: "Failed to create customer" },
          { status: 500 }
        );
      }
      customer = newCustomer;
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        customer_id: customer.id,
        order_id: orderId,
        total: total,
        status: "pending",
      })
      .select()
      .single();

    if (orderError) {
      console.error("Error creating order:", orderError);
      return NextResponse.json(
        { error: "Failed to create order" },
        { status: 500 }
      );
    }

    // Create order items
    const orderItems = items.map(
      (item: {
        id: string;
        name: string;
        price: number;
        downloadUrl: string;
      }) => ({
        order_id: order.id,
        product_id: item.id,
        product_name: item.name,
        price: item.price,
        download_url: item.downloadUrl,
      })
    );

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      console.error("Error creating order items:", itemsError);
    }

    // Create purchase records
    const purchases = items.map((item: { id: string }) => ({
      customer_id: customer!.id,
      product_id: item.id,
      order_id: order.id,
    }));

    const { error: purchasesError } = await supabase
      .from("purchases")
      .upsert(purchases, { onConflict: "customer_id,product_id" });

    if (purchasesError) {
      console.error("Error creating purchases:", purchasesError);
    }

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderId: order.order_id,
        status: order.status,
      },
    });
  } catch (error) {
    console.error("Error in create order:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
