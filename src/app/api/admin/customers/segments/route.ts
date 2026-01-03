import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  bulkRecalculateSegments,
  getSegmentStatistics,
  updateCustomerSegment,
} from "@/lib/segmentation";
import {
  SEGMENT_TIERS,
  TAG_FILTER_OPTIONS,
} from "@/lib/segmentation/constants";
import { clerkClient } from "@clerk/nextjs/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/customers/segments - List customers with enhanced segment data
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

    // Query parameters
    const action = searchParams.get("action");
    const tag = searchParams.get("tag");
    const tier = searchParams.get("tier");
    const sortBy = searchParams.get("sortBy") || "lifetime_value";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const limit = parseInt(searchParams.get("limit") || "100");
    const offset = parseInt(searchParams.get("offset") || "0");
    const search = searchParams.get("search");

    // Handle statistics request
    if (action === "stats") {
      const stats = await getSegmentStatistics();
      return NextResponse.json({
        stats,
        tiers: SEGMENT_TIERS,
        tagOptions: TAG_FILTER_OPTIONS,
      });
    }

    // Build query

    let query = (supabase as any)
      .from("customer_segments")
      .select("*", { count: "exact" })
      .order(sortBy, { ascending: sortOrder === "asc" })
      .range(offset, offset + limit - 1);

    // Apply filters
    if (tag) {
      query = query.contains("tags", [tag]);
    }

    if (tier && tier !== "all") {
      query = query.eq("segment_tier", tier);
    }

    if (search) {
      query = query.ilike("customer_email", `%${search}%`);
    }

    const { data: segments, error, count } = await query;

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

    // Enrich with Clerk user data if needed
    const userIds =
      segments?.map((s: { user_id: string }) => s.user_id).filter(Boolean) ||
      [];

    const clerkUsers: Map<
      string,
      { firstName: string | null; lastName: string | null; imageUrl: string }
    > = new Map();

    if (userIds.length > 0) {
      try {
        // Get customers mapping

        const { data: customers } = await (supabase as any)
          .from("customers")
          .select("id, clerk_id")
          .in("id", userIds);

        const clerkIds =
          customers
            ?.map((c: { clerk_id: string }) => c.clerk_id)
            .filter(Boolean) || [];

        if (clerkIds.length > 0) {
          const clerk = await clerkClient();
          const usersResponse = await clerk.users.getUserList({
            userId: clerkIds.slice(0, 100),
            limit: 100,
          });

          // Create mapping from customer_id to clerk user
          const clerkIdToUser = new Map();
          for (const user of usersResponse.data) {
            clerkIdToUser.set(user.id, {
              firstName: user.firstName,
              lastName: user.lastName,
              imageUrl: user.imageUrl,
            });
          }

          for (const customer of customers || []) {
            const clerkUser = clerkIdToUser.get(customer.clerk_id);
            if (clerkUser) {
              clerkUsers.set(customer.id, clerkUser);
            }
          }
        }
      } catch (clerkError) {
        console.error("Error fetching Clerk users:", clerkError);
      }
    }

    // Merge Clerk data with segments
    const enrichedSegments = (segments || []).map(
      (segment: { user_id: string }) => {
        const clerkUser = clerkUsers.get(segment.user_id);
        return {
          ...segment,
          first_name: clerkUser?.firstName || null,
          last_name: clerkUser?.lastName || null,
          avatar_url: clerkUser?.imageUrl || null,
        };
      }
    );

    return NextResponse.json({
      customers: enrichedSegments,
      total: count || segments?.length || 0,
      availableTags: Array.from(allTags).sort(),
      tiers: Object.keys(SEGMENT_TIERS),
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/customers/segments - Update customer tags or trigger recalculation
export async function PUT(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { customerId, tags, action } = body;

    if (!customerId) {
      return NextResponse.json(
        { error: "Customer ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Handle recalculation request for single customer
    if (action === "recalculate") {
      const result = await updateCustomerSegment(customerId);

      if (!result) {
        return NextResponse.json(
          { error: "Customer not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        message: "Segment recalculated",
        customer: result,
      });
    }

    // Get current customer segment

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

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_customer_segment",
      targetType: "customer_segment",
      targetId: customerId,
      newValue: { tags: newTags, action },
    });

    return NextResponse.json({ customer: data });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/customers/segments - Bulk recalculate all customer segments
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { action } = body;

    // Bulk recalculation using new segmentation library
    if (action === "recalculate_all" || !action) {
      const result = await bulkRecalculateSegments();

      // Log audit action
      await logAdminAction({
        adminEmail: adminContext.email,
        adminId: adminContext.userId,
        action: "bulk_recalculate_segments",
        targetType: "customer_segment",
        newValue: { processed: result.processed, errors: result.errors },
      });

      return NextResponse.json({
        message: "Bulk recalculation complete",
        processed: result.processed,
        errors: result.errors,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
