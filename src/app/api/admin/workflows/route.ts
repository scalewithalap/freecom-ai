import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// Types
interface Trigger {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  conditions: Record<string, unknown>;
  template_id: string | null;
  email_subject: string | null;
  email_content: string | null;
  delay_hours: number;
  segment_filter: Record<string, unknown>;
  is_active: boolean;
  last_run_at: string | null;
  total_sent: number;
  created_at: string;
  updated_at: string;
}

// GET /api/admin/workflows - List all workflows/triggers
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

    const type = searchParams.get("type");
    const active = searchParams.get("active");

    let query = (supabase as any)
      .from("email_triggers")
      .select("*")
      .order("created_at", { ascending: false });

    if (type) {
      query = query.eq("trigger_type", type);
    }
    if (active !== null) {
      query = query.eq("is_active", active === "true");
    }

    const { data: workflows, error } = await query;

    if (error) {
      console.error("Error fetching workflows:", error);
      return NextResponse.json(
        { error: "Failed to fetch workflows" },
        { status: 500 }
      );
    }

    // Calculate stats
    const stats = {
      total: workflows?.length || 0,
      active: workflows?.filter((w: Trigger) => w.is_active).length || 0,
      totalSent:
        workflows?.reduce((sum: number, w: Trigger) => sum + w.total_sent, 0) ||
        0,
      byType: {
        inactivity:
          workflows?.filter((w: Trigger) => w.trigger_type === "inactivity")
            .length || 0,
        win_back:
          workflows?.filter((w: Trigger) => w.trigger_type === "win_back")
            .length || 0,
        post_purchase:
          workflows?.filter((w: Trigger) => w.trigger_type === "post_purchase")
            .length || 0,
        cart_abandoned:
          workflows?.filter((w: Trigger) => w.trigger_type === "cart_abandoned")
            .length || 0,
        subscription_cancelled:
          workflows?.filter(
            (w: Trigger) => w.trigger_type === "subscription_cancelled"
          ).length || 0,
        new_subscriber:
          workflows?.filter((w: Trigger) => w.trigger_type === "new_subscriber")
            .length || 0,
      },
    };

    return NextResponse.json({
      workflows: workflows || [],
      stats,
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/workflows - Create a new workflow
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
      conditions = {},
      template_id,
      email_subject,
      email_content,
      delay_hours = 0,
      segment_filter = {},
      is_active = true,
    } = body;

    if (!name || !trigger_type) {
      return NextResponse.json(
        { error: "Name and trigger type are required" },
        { status: 400 }
      );
    }

    // Validate trigger type
    const validTypes = [
      "inactivity",
      "win_back",
      "post_purchase",
      "cart_abandoned",
      "subscription_cancelled",
      "new_subscriber",
      "birthday",
      "custom",
    ];
    if (!validTypes.includes(trigger_type)) {
      return NextResponse.json(
        { error: "Invalid trigger type" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: workflow, error } = await (supabase as any)
      .from("email_triggers")
      .insert({
        name,
        description,
        trigger_type,
        conditions,
        template_id,
        email_subject,
        email_content,
        delay_hours,
        segment_filter,
        is_active,
        created_by: adminContext.userId,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating workflow:", error);
      return NextResponse.json(
        { error: "Failed to create workflow" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_workflow",
      targetType: "workflow",
      targetId: workflow.id,
      newValue: { name: workflow.name, trigger_type: workflow.trigger_type },
    });

    return NextResponse.json({ workflow });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/workflows - Update a workflow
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
        { error: "Workflow ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: workflow, error } = await (supabase as any)
      .from("email_triggers")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating workflow:", error);
      return NextResponse.json(
        { error: "Failed to update workflow" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_workflow",
      targetType: "workflow",
      targetId: id,
      newValue: updates,
    });

    return NextResponse.json({ workflow });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/admin/workflows - Delete a workflow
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
        { error: "Workflow ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("email_triggers")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting workflow:", error);
      return NextResponse.json(
        { error: "Failed to delete workflow" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_workflow",
      targetType: "workflow",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
