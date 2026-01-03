import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// Popup interface for type safety
interface MarketingPopup {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  target_audience: string;
  show_on_pages: string[];
  trigger_type: string;
  trigger_delay_seconds: number;
  trigger_scroll_percent: number;
  frequency: string;
  cooldown_hours: number;
  position: string;
  animation: string;
  title: string;
  description: string | null;
  button_text: string;
  button_url: string | null;
  image_url: string | null;
  success_title: string;
  success_message: string;
  footer_text: string;
  show_email_field: boolean;
  show_name_field: boolean;
  email_required: boolean;
  created_at: string;
  updated_at: string;
}

// GET /api/admin/popups - List all popups
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data: popups, error } = await (supabase as any)
      .from("marketing_popups")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ popups: popups || [] });
  } catch (error) {
    console.error("Error fetching popups:", error);
    return NextResponse.json(
      { error: "Failed to fetch popups" },
      { status: 500 }
    );
  }
}

// POST /api/admin/popups - Create new popup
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
    const supabase = createServerSupabaseClient();

    // Generate slug from name if not provided
    const slug =
      body.slug ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const popupData: Partial<MarketingPopup> = {
      name: body.name,
      slug,
      is_active: body.is_active ?? true,
      target_audience: body.target_audience || "first_time",
      show_on_pages: body.show_on_pages || ["*"],
      trigger_type: body.trigger_type || "time_delay",
      trigger_delay_seconds: body.trigger_delay_seconds || 10,
      trigger_scroll_percent: body.trigger_scroll_percent || 50,
      frequency: body.frequency || "once_per_user",
      cooldown_hours: body.cooldown_hours || 24,
      position: body.position || "center",
      animation: body.animation || "fade",
      title: body.title,
      description: body.description || null,
      button_text: body.button_text || "Submit",
      button_url: body.button_url || null,
      image_url: body.image_url || null,
      success_title: body.success_title || "Success!",
      success_message: body.success_message || "Thank you for subscribing!",
      footer_text: body.footer_text || "No spam, ever. Unsubscribe anytime.",
      show_email_field: body.show_email_field ?? true,
      show_name_field: body.show_name_field ?? false,
      email_required: body.email_required ?? true,
    };

    const { data: popup, error } = await (supabase as any)
      .from("marketing_popups")
      .insert(popupData)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_popup",
      targetType: "popup",
      targetId: popup.id,
      newValue: { name: popup.name, slug: popup.slug },
    });

    return NextResponse.json({ popup }, { status: 201 });
  } catch (error) {
    console.error("Error creating popup:", error);
    return NextResponse.json(
      { error: "Failed to create popup" },
      { status: 500 }
    );
  }
}
