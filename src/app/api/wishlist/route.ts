import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";

// Create an untyped Supabase client for tables not yet in generated types
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// GET /api/wishlist - Get user's saved items
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ savedItems: [] });
    }

    // Get customer
    const { data: customer } = await supabase
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({ savedItems: [] });
    }

    // Get saved items
    const { data: savedItems, error } = await supabase
      .from("saved_items")
      .select("product_id")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching saved items:", error);
      return NextResponse.json({ savedItems: [] });
    }

    return NextResponse.json({
      savedItems:
        savedItems?.map((item: { product_id: string }) => item.product_id) ||
        [],
    });
  } catch (error) {
    console.error("Error in wishlist GET:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/wishlist - Add item to wishlist
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { productId } = body;

    if (!productId) {
      return NextResponse.json(
        { error: "Product ID required" },
        { status: 400 }
      );
    }

    // Get or create customer
    let { data: customer } = await supabase
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      // Create customer record if it doesn't exist
      const { data: newCustomer, error: createError } = await supabase
        .from("customers")
        .insert({ clerk_id: userId, email: "" })
        .select("id")
        .single();

      if (createError) {
        console.error("Error creating customer:", createError);
        return NextResponse.json(
          { error: "Failed to create customer" },
          { status: 500 }
        );
      }
      customer = newCustomer;
    }

    // Add to saved items (upsert to handle duplicates)
    const { error } = await supabase
      .from("saved_items")
      .upsert(
        { customer_id: customer.id, product_id: productId },
        { onConflict: "customer_id,product_id" }
      );

    if (error) {
      console.error("Error saving item:", error);
      return NextResponse.json(
        { error: "Failed to save item" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in wishlist POST:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE /api/wishlist - Remove item from wishlist
export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { productId } = body;

    if (!productId) {
      return NextResponse.json(
        { error: "Product ID required" },
        { status: 400 }
      );
    }

    // Get customer
    const { data: customer } = await supabase
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({ success: true }); // Nothing to delete
    }

    // Remove from saved items
    const { error } = await supabase
      .from("saved_items")
      .delete()
      .eq("customer_id", customer.id)
      .eq("product_id", productId);

    if (error) {
      console.error("Error removing item:", error);
      return NextResponse.json(
        { error: "Failed to remove item" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in wishlist DELETE:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
