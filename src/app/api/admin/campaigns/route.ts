import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// Types
interface Campaign {
  id: string;
  name: string;
  subject: string;
  preview_text: string | null;
  html_content: string | null;
  template_id: string | null;
  status: string;
  campaign_type: string;
  segment_filter: Record<string, unknown>;
  scheduled_at: string | null;
  sent_at: string | null;
  total_recipients: number;
  sent_count: number;
  open_count: number;
  click_count: number;
  unsubscribe_count: number;
  bounce_count: number;
  created_at: string;
  updated_at: string;
}

interface CampaignVariant {
  id: string;
  campaign_id: string;
  variant_name: string;
  subject: string | null;
  preview_text: string | null;
  html_content: string | null;
  allocation_percent: number;
  is_winner: boolean;
  sent_count: number;
  open_count: number;
  click_count: number;
  unsubscribe_count: number;
}

// GET /api/admin/campaigns - List all campaigns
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

    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    let query = (supabase as any)
      .from("email_campaigns")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq("status", status);
    }
    if (type) {
      query = query.eq("campaign_type", type);
    }

    const { data: campaigns, count, error } = await query;

    if (error) {
      console.error("Error fetching campaigns:", error);
      return NextResponse.json(
        { error: "Failed to fetch campaigns" },
        { status: 500 }
      );
    }

    // Get variants for ab-test campaigns
    const abTestCampaigns =
      campaigns?.filter((c: Campaign) => c.campaign_type === "ab-test") || [];
    let variants: CampaignVariant[] = [];

    if (abTestCampaigns.length > 0) {
      const { data: variantData } = await (supabase as any)
        .from("email_campaign_variants")
        .select("*")
        .in(
          "campaign_id",
          abTestCampaigns.map((c: Campaign) => c.id)
        );
      variants = variantData || [];
    }

    // Attach variants to campaigns
    const campaignsWithVariants = campaigns?.map((campaign: Campaign) => ({
      ...campaign,
      variants: variants.filter((v) => v.campaign_id === campaign.id),
    }));

    // Calculate stats
    const stats = {
      total: count || 0,
      draft:
        campaigns?.filter((c: Campaign) => c.status === "draft").length || 0,
      scheduled:
        campaigns?.filter((c: Campaign) => c.status === "scheduled").length ||
        0,
      sent: campaigns?.filter((c: Campaign) => c.status === "sent").length || 0,
      sending:
        campaigns?.filter((c: Campaign) => c.status === "sending").length || 0,
    };

    return NextResponse.json({
      campaigns: campaignsWithVariants || [],
      stats,
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (count || 0) > offset + limit,
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/campaigns - Create a new campaign
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const {
      name,
      subject,
      preview_text,
      html_content,
      template_id,
      campaign_type = "one-time",
      segment_filter = {},
      scheduled_at,
      variants, // For A/B tests
    } = body;

    if (!name || !subject) {
      return NextResponse.json(
        { error: "Name and subject are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Create campaign

    const { data: campaign, error } = await (supabase as any)
      .from("email_campaigns")
      .insert({
        name,
        subject,
        preview_text,
        html_content,
        template_id,
        campaign_type,
        segment_filter,
        scheduled_at,
        status: scheduled_at ? "scheduled" : "draft",
        created_by: adminContext.userId,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating campaign:", error);
      return NextResponse.json(
        { error: "Failed to create campaign" },
        { status: 500 }
      );
    }

    // Create variants for A/B test
    if (campaign_type === "ab-test" && variants && variants.length > 0) {
      const variantInserts = variants.map(
        (v: {
          variant_name: string;
          subject?: string;
          preview_text?: string;
          html_content?: string;
          allocation_percent?: number;
        }) => ({
          campaign_id: campaign.id,
          variant_name: v.variant_name,
          subject: v.subject || subject,
          preview_text: v.preview_text || preview_text,
          html_content: v.html_content || html_content,
          allocation_percent:
            v.allocation_percent || Math.floor(100 / variants.length),
        })
      );

      const { data: createdVariants, error: variantError } = await (
        supabase as any
      )
        .from("email_campaign_variants")
        .insert(variantInserts)
        .select();

      if (variantError) {
        console.error("Error creating variants:", variantError);
      }

      return NextResponse.json({
        campaign: { ...campaign, variants: createdVariants || [] },
      });
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_campaign",
      targetType: "campaign",
      targetId: campaign.id,
      newValue: { name: campaign.name, campaign_type: campaign.campaign_type },
    });

    return NextResponse.json({ campaign });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/campaigns - Update a campaign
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
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Campaign ID required" },
        { status: 400 }
      );
    }

    // Don't allow updating sent campaigns
    const supabase = createServerSupabaseClient();

    const { data: existing } = await (supabase as any)
      .from("email_campaigns")
      .select("status")
      .eq("id", id)
      .single();

    if (existing?.status === "sent" || existing?.status === "sending") {
      return NextResponse.json(
        { error: "Cannot update a campaign that has been sent" },
        { status: 400 }
      );
    }

    // Update campaign

    const { data: campaign, error } = await (supabase as any)
      .from("email_campaigns")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating campaign:", error);
      return NextResponse.json(
        { error: "Failed to update campaign" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_campaign",
      targetType: "campaign",
      targetId: id,
      newValue: updates,
    });

    return NextResponse.json({ campaign });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/admin/campaigns - Delete a campaign
export async function DELETE(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Campaign ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if campaign is sent

    const { data: existing } = await (supabase as any)
      .from("email_campaigns")
      .select("status")
      .eq("id", id)
      .single();

    if (existing?.status === "sent") {
      return NextResponse.json(
        {
          error:
            "Cannot delete a campaign that has been sent. Archive it instead.",
        },
        { status: 400 }
      );
    }

    // Delete campaign (variants will be deleted via CASCADE)

    const { error } = await (supabase as any)
      .from("email_campaigns")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting campaign:", error);
      return NextResponse.json(
        { error: "Failed to delete campaign" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_campaign",
      targetType: "campaign",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
