import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ADMIN_EMAILS = ["scalewithalap@gmail.com"];

// GET /api/admin/customers/segments - List customers with segments
export async function GET(req: NextRequest) {
  try {
    const { userId, sessionClaims } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userEmail = sessionClaims?.email as string;
    if (!ADMIN_EMAILS.includes(userEmail)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const tag = searchParams.get("tag");
    const sortBy = searchParams.get("sortBy") || "lifetime_value";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const limit = parseInt(searchParams.get("limit") || "50");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("customer_segments")
      .select("*")
      .order(sortBy, { ascending: sortOrder === "asc" })
      .limit(limit);

    if (tag) {
      query = query.contains("tags", [tag]);
    }

    const { data: segments, error } = await query;

    if (error) {
      console.error("Error fetching segments:", error);
      return NextResponse.json(
        { error: "Failed to fetch segments" },
        { status: 500 }
      );
    }

    // Get unique tags for filter dropdown
    const allTags = new Set<string>();
    segments?.forEach((s: { tags?: string[] }) => {
      s.tags?.forEach((t) => allTags.add(t));
    });

    return NextResponse.json({
      customers: segments || [],
      availableTags: Array.from(allTags).sort(),
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/customers/segments - Update customer tags
export async function PUT(req: NextRequest) {
  try {
    const { userId, sessionClaims } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userEmail = sessionClaims?.email as string;
    if (!ADMIN_EMAILS.includes(userEmail)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { customerId, tags, action } = body;

    if (!customerId) {
      return NextResponse.json(
        { error: "Customer ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get current customer segment
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existing } = await (supabase as any)
      .from("customer_segments")
      .select("*")
      .eq("user_id", customerId)
      .single();

    let newTags = tags || [];

    if (action === "add" && existing) {
      newTags = [...new Set([...(existing.tags || []), ...tags])];
    } else if (action === "remove" && existing) {
      newTags = (existing.tags || []).filter((t: string) => !tags.includes(t));
    }

    // Upsert customer segment
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("customer_segments")
      .upsert(
        {
          user_id: customerId,
          tags: newTags,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      )
      .select()
      .single();

    if (error) {
      console.error("Error updating segment:", error);
      return NextResponse.json(
        { error: "Failed to update segment" },
        { status: 500 }
      );
    }

    return NextResponse.json({ customer: data });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/customers/segments - Auto-tag customers based on criteria
export async function POST(req: NextRequest) {
  try {
    const { userId, sessionClaims } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userEmail = sessionClaims?.email as string;
    if (!ADMIN_EMAILS.includes(userEmail)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const supabase = createServerSupabaseClient();

    // Get all orders with customer info
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: orders } = await (supabase as any)
      .from("orders")
      .select("user_id, total, created_at")
      .eq("status", "completed");

    if (!orders || orders.length === 0) {
      return NextResponse.json({ message: "No orders to process", updated: 0 });
    }

    // Aggregate by user
    const customerStats: Record<
      string,
      { total: number; count: number; first: string; last: string }
    > = {};

    orders.forEach(
      (order: { user_id: string; total: number; created_at: string }) => {
        if (!customerStats[order.user_id]) {
          customerStats[order.user_id] = {
            total: 0,
            count: 0,
            first: order.created_at,
            last: order.created_at,
          };
        }
        customerStats[order.user_id].total += order.total;
        customerStats[order.user_id].count += 1;
        if (order.created_at < customerStats[order.user_id].first) {
          customerStats[order.user_id].first = order.created_at;
        }
        if (order.created_at > customerStats[order.user_id].last) {
          customerStats[order.user_id].last = order.created_at;
        }
      }
    );

    // Define tagging rules
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    let updated = 0;

    for (const [userId, stats] of Object.entries(customerStats)) {
      const tags: string[] = [];

      // VIP: spent over $500
      if (stats.total >= 500) tags.push("vip");
      // Repeat buyer: 2+ orders
      else if (stats.count >= 2) tags.push("repeat");
      // New: first order in last 30 days
      else if (
        new Date(stats.first) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      ) {
        tags.push("new");
      }

      // At-risk: no purchase in 6 months
      if (new Date(stats.last) < sixMonthsAgo) {
        tags.push("at-risk");
      }

      // Upsert
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from("customer_segments").upsert(
        {
          user_id: userId,
          tags,
          lifetime_value: stats.total,
          order_count: stats.count,
          first_purchase_at: stats.first,
          last_purchase_at: stats.last,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

      updated++;
    }

    return NextResponse.json({ message: "Auto-tagging complete", updated });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
