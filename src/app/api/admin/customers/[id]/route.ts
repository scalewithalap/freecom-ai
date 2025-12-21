import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { clerkClient } from "@clerk/nextjs/server";

interface PageParams {
  params: Promise<{ id: string }>;
}

// GET /api/admin/customers/[id] - Get single customer with orders and Clerk data
export async function GET(req: Request, { params }: PageParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const supabase = createServerSupabaseClient();

    // Get customer
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: customer, error: customerError } = await (supabase as any)
      .from("customers")
      .select("*")
      .eq("id", id)
      .single();

    if (customerError || !customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // Fetch Clerk user data for name and avatar
    let clerkUser = null;
    if (customer.clerk_id) {
      try {
        const clerk = await clerkClient();
        clerkUser = await clerk.users.getUser(customer.clerk_id);
      } catch (clerkError) {
        console.error("Error fetching Clerk user:", clerkError);
        // Continue without Clerk data
      }
    }

    // Merge Clerk data with customer
    const enrichedCustomer = {
      ...customer,
      first_name: clerkUser?.firstName || customer.first_name,
      last_name: clerkUser?.lastName || customer.last_name,
      avatar_url: clerkUser?.imageUrl || null,
    };

    // Get customer's orders
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: orders } = await (supabase as any)
      .from("orders")
      .select("*")
      .eq("customer_id", id)
      .order("created_at", { ascending: false });

    // Calculate stats
    const completedOrders = (orders || []).filter(
      (o: { status: string }) => o.status === "completed"
    );
    const totalSpent = completedOrders.reduce(
      (sum: number, o: { total: string }) => sum + (parseFloat(o.total) || 0),
      0
    );

    const stats = {
      totalOrders: completedOrders.length,
      totalSpent,
      avgOrderValue: completedOrders.length > 0 ? totalSpent / completedOrders.length : 0,
      firstOrder: completedOrders.length > 0 
        ? completedOrders[completedOrders.length - 1]?.created_at 
        : null,
      lastOrder: completedOrders.length > 0 
        ? completedOrders[0]?.created_at 
        : null,
    };

    return NextResponse.json({
      customer: enrichedCustomer,
      orders: orders || [],
      stats,
    });
  } catch (error) {
    console.error("Error fetching customer:", error);
    return NextResponse.json(
      { error: "Failed to fetch customer" },
      { status: 500 }
    );
  }
}
