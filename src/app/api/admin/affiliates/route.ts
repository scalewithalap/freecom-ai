import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/affiliates - List all affiliates
export async function GET(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  const supabase = createServerSupabaseClient();

  let query = (supabase as any)
    .from("affiliates")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq("status", status);
  }

  const { data: affiliates, error, count } = await query;

  if (error) {
    console.error("Error fetching affiliates:", error);
    return NextResponse.json(
      { error: "Failed to fetch affiliates" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    affiliates,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  });
}

// POST /api/admin/affiliates - Create affiliate (admin-initiated)
export async function POST(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { clerk_id, email, name, commission_rate, status } = body;

    if (!clerk_id || !email || !name) {
      return NextResponse.json(
        { error: "Missing required fields: clerk_id, email, name" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Generate unique referral code
    let referralCode: string;
    let isUnique = false;

    while (!isUnique) {
      // Generate 8-char alphanumeric code
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      referralCode = Array.from(
        { length: 8 },
        () => chars[Math.floor(Math.random() * chars.length)]
      ).join("");

      const { data: existing } = await (supabase as any)
        .from("affiliates")
        .select("id")
        .eq("referral_code", referralCode)
        .single();

      if (!existing) {
        isUnique = true;
      }
    }

    // Fetch global commission rate from site settings if not provided
    let effectiveCommissionRate = commission_rate;
    if (!effectiveCommissionRate) {
      const { data: commissionSetting } = await (supabase as any)
        .from("site_settings")
        .select("value")
        .eq("key", "affiliate_commission_rate")
        .single();

      effectiveCommissionRate = commissionSetting?.value?.value || 10;
    }

    const { data: affiliate, error } = await (supabase as any)
      .from("affiliates")
      .insert({
        clerk_id,
        email,
        name,
        referral_code: referralCode!,
        commission_rate: effectiveCommissionRate,
        status: status || "approved",
        approved_at: status === "approved" ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating affiliate:", error);
      return NextResponse.json(
        { error: "Failed to create affiliate" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_affiliate",
      targetType: "affiliate",
      targetId: affiliate.id,
      newValue: {
        email: affiliate.email,
        name: affiliate.name,
        status: affiliate.status,
      },
    });

    return NextResponse.json({ affiliate }, { status: 201 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
