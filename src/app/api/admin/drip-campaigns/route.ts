import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// Types
interface DripCampaign {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_conditions: Record<string, unknown>;
  is_active: boolean;
  total_enrolled: number;
  total_completed: number;
  created_at: string;
  updated_at: string;
}

interface DripStep {
  id: string;
  drip_campaign_id: string;
  step_order: number;
  step_name: string | null;
  delay_days: number;
  delay_hours: number;
  subject: string;
  preview_text: string | null;
  template_id: string | null;
  html_content: string | null;
  send_conditions: Record<string, unknown>;
  sent_count: number;
  open_count: number;
  click_count: number;
}

// GET /api/admin/drip-campaigns - List all drip campaigns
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

    const active = searchParams.get("active");
    const includeSteps = searchParams.get("includeSteps") === "true";

    let query = (supabase as any)
      .from("email_drip_campaigns")
      .select("*")
      .order("created_at", { ascending: false });

    if (active !== null) {
      query = query.eq("is_active", active === "true");
    }

    const { data: campaigns, error } = await query;

    if (error) {
      console.error("Error fetching drip campaigns:", error);
      return NextResponse.json(
        { error: "Failed to fetch drip campaigns" },
        { status: 500 }
      );
    }

    let campaignsWithData = campaigns || [];

    // Include steps if requested
    if (includeSteps && campaigns && campaigns.length > 0) {
      const { data: allSteps } = await (supabase as any)
        .from("email_drip_steps")
        .select("*")
        .in(
          "drip_campaign_id",
          campaigns.map((c: DripCampaign) => c.id)
        )
        .order("step_order");

      campaignsWithData = campaigns.map((campaign: DripCampaign) => ({
        ...campaign,
        steps: (allSteps || []).filter(
          (s: DripStep) => s.drip_campaign_id === campaign.id
        ),
      }));
    }

    // Get enrollment counts

    const { data: enrollments } = await (supabase as any)
      .from("email_drip_enrollments")
      .select("drip_campaign_id, status");

    const enrollmentCounts = (enrollments || []).reduce(
      (
        acc: Record<
          string,
          { active: number; completed: number; total: number }
        >,
        e: { drip_campaign_id: string; status: string }
      ) => {
        if (!acc[e.drip_campaign_id]) {
          acc[e.drip_campaign_id] = { active: 0, completed: 0, total: 0 };
        }
        acc[e.drip_campaign_id].total++;
        if (e.status === "active") acc[e.drip_campaign_id].active++;
        if (e.status === "completed") acc[e.drip_campaign_id].completed++;
        return acc;
      },
      {} as Record<string, { active: number; completed: number; total: number }>
    );

    campaignsWithData = campaignsWithData.map(
      (campaign: DripCampaign & { steps?: DripStep[] }) => ({
        ...campaign,
        enrollmentStats: enrollmentCounts[campaign.id] || {
          active: 0,
          completed: 0,
          total: 0,
        },
      })
    );

    // Overall stats
    const stats = {
      total: campaigns?.length || 0,
      active: campaigns?.filter((c: DripCampaign) => c.is_active).length || 0,
      totalEnrolled: Object.values(enrollmentCounts).reduce(
        (sum: number, c) => sum + (c as { total: number }).total,
        0
      ),
      totalCompleted: Object.values(enrollmentCounts).reduce(
        (sum: number, c) => sum + (c as { completed: number }).completed,
        0
      ),
    };

    return NextResponse.json({
      campaigns: campaignsWithData,
      stats,
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/drip-campaigns - Create a new drip campaign with steps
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
      description,
      trigger_type,
      trigger_conditions = {},
      is_active = true,
      steps = [],
    } = body;

    if (!name || !trigger_type) {
      return NextResponse.json(
        { error: "Name and trigger type are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Create drip campaign

    const { data: campaign, error } = await (supabase as any)
      .from("email_drip_campaigns")
      .insert({
        name,
        description,
        trigger_type,
        trigger_conditions,
        is_active,
        created_by: adminContext.userId,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating drip campaign:", error);
      return NextResponse.json(
        { error: "Failed to create drip campaign" },
        { status: 500 }
      );
    }

    // Create steps
    let createdSteps: DripStep[] = [];
    if (steps.length > 0) {
      const stepInserts = steps.map(
        (step: Partial<DripStep>, index: number) => ({
          drip_campaign_id: campaign.id,
          step_order: index + 1,
          step_name: step.step_name || `Step ${index + 1}`,
          delay_days: step.delay_days || 1,
          delay_hours: step.delay_hours || 0,
          subject: step.subject,
          preview_text: step.preview_text,
          template_id: step.template_id,
          html_content: step.html_content,
          send_conditions: step.send_conditions || {},
        })
      );

      const { data: stepsData, error: stepsError } = await (supabase as any)
        .from("email_drip_steps")
        .insert(stepInserts)
        .select();

      if (stepsError) {
        console.error("Error creating steps:", stepsError);
      }
      createdSteps = stepsData || [];
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_drip_campaign",
      targetType: "drip_campaign",
      targetId: campaign.id,
      newValue: { name: campaign.name, trigger_type: campaign.trigger_type },
    });

    return NextResponse.json({
      campaign: {
        ...campaign,
        steps: createdSteps,
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/drip-campaigns - Update a drip campaign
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
    const { id, steps, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Campaign ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Update campaign

    const { data: campaign, error } = await (supabase as any)
      .from("email_drip_campaigns")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating drip campaign:", error);
      return NextResponse.json(
        { error: "Failed to update drip campaign" },
        { status: 500 }
      );
    }

    // Update steps if provided
    if (steps) {
      for (const step of steps as (DripStep & { _delete?: boolean })[]) {
        if (step._delete && step.id) {
          // Delete step

          await (supabase as any)
            .from("email_drip_steps")
            .delete()
            .eq("id", step.id);
        } else if (step.id) {
          // Update existing step

          await (supabase as any)
            .from("email_drip_steps")
            .update({
              step_order: step.step_order,
              step_name: step.step_name,
              delay_days: step.delay_days,
              delay_hours: step.delay_hours,
              subject: step.subject,
              preview_text: step.preview_text,
              template_id: step.template_id,
              html_content: step.html_content,
              send_conditions: step.send_conditions,
            })
            .eq("id", step.id);
        } else {
          // Create new step

          await (supabase as any).from("email_drip_steps").insert({
            drip_campaign_id: id,
            step_order: step.step_order,
            step_name: step.step_name,
            delay_days: step.delay_days,
            delay_hours: step.delay_hours,
            subject: step.subject,
            preview_text: step.preview_text,
            template_id: step.template_id,
            html_content: step.html_content,
            send_conditions: step.send_conditions || {},
          });
        }
      }
    }

    // Fetch updated campaign with steps

    const { data: updatedSteps } = await (supabase as any)
      .from("email_drip_steps")
      .select("*")
      .eq("drip_campaign_id", id)
      .order("step_order");

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_drip_campaign",
      targetType: "drip_campaign",
      targetId: id,
      newValue: updates,
    });

    return NextResponse.json({
      campaign: {
        ...campaign,
        steps: updatedSteps || [],
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/admin/drip-campaigns - Delete a drip campaign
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

    // Check for active enrollments

    const { data: activeEnrollments } = await (supabase as any)
      .from("email_drip_enrollments")
      .select("id")
      .eq("drip_campaign_id", id)
      .eq("status", "active")
      .limit(1);

    if (activeEnrollments && activeEnrollments.length > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot delete campaign with active enrollments. Pause it first.",
        },
        { status: 400 }
      );
    }

    // Delete campaign (steps and enrollments cascade)

    const { error } = await (supabase as any)
      .from("email_drip_campaigns")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting drip campaign:", error);
      return NextResponse.json(
        { error: "Failed to delete drip campaign" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_drip_campaign",
      targetType: "drip_campaign",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
