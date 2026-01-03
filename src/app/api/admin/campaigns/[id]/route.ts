import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

interface Params {
  params: Promise<{ id: string }>;
}

// GET /api/admin/campaigns/[id] - Get single campaign with full details
export async function GET(req: NextRequest, { params }: Params) {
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

    // Get campaign

    const { data: campaign, error } = await (supabase as any)
      .from("email_campaigns")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    // Get variants if A/B test
    let variants = [];
    if (campaign.campaign_type === "ab-test") {
      const { data: variantData } = await (supabase as any)
        .from("email_campaign_variants")
        .select("*")
        .eq("campaign_id", id)
        .order("variant_name");
      variants = variantData || [];
    }

    // Get email events for this campaign

    const { data: events } = await (supabase as any)
      .from("email_events")
      .select("event_type, variant_id, created_at")
      .eq("campaign_id", id);

    // Calculate detailed analytics
    const analytics = {
      sent:
        events?.filter((e: { event_type: string }) => e.event_type === "sent")
          .length || 0,
      opened:
        events?.filter((e: { event_type: string }) => e.event_type === "opened")
          .length || 0,
      clicked:
        events?.filter(
          (e: { event_type: string }) => e.event_type === "clicked"
        ).length || 0,
      unsubscribed:
        events?.filter(
          (e: { event_type: string }) => e.event_type === "unsubscribed"
        ).length || 0,
      bounced:
        events?.filter(
          (e: { event_type: string }) => e.event_type === "bounced"
        ).length || 0,
    };

    // Calculate rates
    const openRate =
      analytics.sent > 0
        ? ((analytics.opened / analytics.sent) * 100).toFixed(2)
        : "0";
    const clickRate =
      analytics.opened > 0
        ? ((analytics.clicked / analytics.opened) * 100).toFixed(2)
        : "0";
    const unsubscribeRate =
      analytics.sent > 0
        ? ((analytics.unsubscribed / analytics.sent) * 100).toFixed(2)
        : "0";

    // Per-variant analytics for A/B tests
    const variantAnalytics = variants.map(
      (variant: { id: string; variant_name: string }) => {
        const variantEvents =
          events?.filter(
            (e: { variant_id: string }) => e.variant_id === variant.id
          ) || [];
        const vSent = variantEvents.filter(
          (e: { event_type: string }) => e.event_type === "sent"
        ).length;
        const vOpened = variantEvents.filter(
          (e: { event_type: string }) => e.event_type === "opened"
        ).length;
        const vClicked = variantEvents.filter(
          (e: { event_type: string }) => e.event_type === "clicked"
        ).length;

        return {
          variant_id: variant.id,
          variant_name: variant.variant_name,
          sent: vSent,
          opened: vOpened,
          clicked: vClicked,
          openRate: vSent > 0 ? ((vOpened / vSent) * 100).toFixed(2) : "0",
          clickRate:
            vOpened > 0 ? ((vClicked / vOpened) * 100).toFixed(2) : "0",
        };
      }
    );

    return NextResponse.json({
      campaign: {
        ...campaign,
        variants,
      },
      analytics: {
        ...analytics,
        openRate,
        clickRate,
        unsubscribeRate,
        byVariant: variantAnalytics,
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/campaigns/[id] - Update a specific campaign
export async function PUT(req: NextRequest, { params }: Params) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const supabase = createServerSupabaseClient();

    // Check status

    const { data: existing } = await (supabase as any)
      .from("email_campaigns")
      .select("status, campaign_type")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    if (existing.status === "sent" || existing.status === "sending") {
      return NextResponse.json(
        { error: "Cannot update a campaign that has been sent" },
        { status: 400 }
      );
    }

    // Separate variants from campaign updates
    const { variants, ...campaignUpdates } = body;

    // Update campaign

    const { data: campaign, error } = await (supabase as any)
      .from("email_campaigns")
      .update(campaignUpdates)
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

    // Update variants if provided and campaign is A/B test
    if (existing.campaign_type === "ab-test" && variants) {
      for (const variant of variants) {
        if (variant.id) {
          // Update existing variant

          await (supabase as any)
            .from("email_campaign_variants")
            .update({
              subject: variant.subject,
              preview_text: variant.preview_text,
              html_content: variant.html_content,
              allocation_percent: variant.allocation_percent,
            })
            .eq("id", variant.id);
        } else {
          // Create new variant

          await (supabase as any).from("email_campaign_variants").insert({
            campaign_id: id,
            variant_name: variant.variant_name,
            subject: variant.subject,
            preview_text: variant.preview_text,
            html_content: variant.html_content,
            allocation_percent: variant.allocation_percent,
          });
        }
      }
    }

    // Fetch updated campaign with variants

    const { data: updatedVariants } = await (supabase as any)
      .from("email_campaign_variants")
      .select("*")
      .eq("campaign_id", id);

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_campaign",
      targetType: "campaign",
      targetId: id,
      newValue: campaignUpdates,
    });

    return NextResponse.json({
      campaign: {
        ...campaign,
        variants: updatedVariants || [],
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/admin/campaigns/[id] - Delete a specific campaign
export async function DELETE(req: NextRequest, { params }: Params) {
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

    // Check status

    const { data: existing } = await (supabase as any)
      .from("email_campaigns")
      .select("status")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    if (existing.status === "sent") {
      return NextResponse.json(
        { error: "Cannot delete a sent campaign" },
        { status: 400 }
      );
    }

    // Delete campaign (variants cascaded)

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
