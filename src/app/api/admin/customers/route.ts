import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { clerkClient } from "@clerk/nextjs/server";

interface CustomerWithClerk {
  id: string;
  clerk_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  created_at: string;
  order_count: number;
  total_spent: number;
}

// GET /api/admin/customers - Get all customers with order stats and Clerk data
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const supabase = createServerSupabaseClient();

    // Get all customers
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: customers, error } = await (supabase as any)
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Get order stats for each customer
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: orders } = await (supabase as any)
      .from("orders")
      .select("customer_id, total, status");

    // Calculate stats per customer
    const customerStats = new Map<string, { order_count: number; total_spent: number }>();
    
    for (const order of orders || []) {
      if (order.status === "completed") {
        const stats = customerStats.get(order.customer_id) || { order_count: 0, total_spent: 0 };
        stats.order_count += 1;
        stats.total_spent += parseFloat(order.total) || 0;
        customerStats.set(order.customer_id, stats);
      }
    }

    // Fetch Clerk user data for names and avatars
    const clerk = await clerkClient();
    const clerkUserIds = (customers || [])
      .map((c: { clerk_id: string }) => c.clerk_id)
      .filter(Boolean);

    const clerkUsers: Map<string, { firstName: string | null; lastName: string | null; imageUrl: string }> = new Map();
    
    if (clerkUserIds.length > 0) {
      try {
        const usersResponse = await clerk.users.getUserList({
          userId: clerkUserIds,
          limit: 100,
        });
        
        for (const user of usersResponse.data) {
          clerkUsers.set(user.id, {
            firstName: user.firstName,
            lastName: user.lastName,
            imageUrl: user.imageUrl,
          });
        }
      } catch (clerkError) {
        console.error("Error fetching Clerk users:", clerkError);
        // Continue without Clerk data
      }
    }

    // Merge stats and Clerk data with customers
    const customersWithStats: CustomerWithClerk[] = (customers || []).map(
      (customer: { id: string; clerk_id: string; email: string; first_name: string | null; last_name: string | null; created_at: string }) => {
        const clerkUser = clerkUsers.get(customer.clerk_id);
        return {
          ...customer,
          first_name: clerkUser?.firstName || customer.first_name,
          last_name: clerkUser?.lastName || customer.last_name,
          avatar_url: clerkUser?.imageUrl || null,
          order_count: customerStats.get(customer.id)?.order_count || 0,
          total_spent: customerStats.get(customer.id)?.total_spent || 0,
        };
      }
    );

    return NextResponse.json({
      customers: customersWithStats,
      total: customersWithStats.length,
    });
  } catch (error) {
    console.error("Error fetching customers:", error);
    return NextResponse.json(
      { error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}
