import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface SalesTickerEntry {
  id: string;
  location: string;
  product_name: string;
  is_fake: boolean;
  is_active: boolean;
  created_at: string;
}

interface SalesTickerSettings {
  enabled: boolean;
  show_real_orders: boolean;
  show_fake_orders: boolean;
  interval_seconds: number;
  display_duration_seconds: number;
  position: string;
  animation_style: string;
  max_notifications_per_session: number;
  hide_on_mobile: boolean;
  hide_on_product_page: boolean;
  custom_message_template: string | null;
}

// GET /api/admin/sales-ticker - Get all ticker entries and settings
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

    // Fetch all ticker entries
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: entries, error: entriesError } = await (supabase as any)
      .from("sales_ticker")
      .select("*")
      .order("created_at", { ascending: false });

    if (entriesError) {
      console.error("Error fetching sales ticker entries:", entriesError);
    }

    // Fetch settings
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: settings, error: settingsError } = await (supabase as any)
      .from("sales_ticker_settings")
      .select("*")
      .single();

    if (settingsError) {
      console.error("Error fetching sales ticker settings:", settingsError);
    }

    return NextResponse.json({
      entries: entries || [],
      settings: settings || {
        enabled: true,
        show_real_orders: true,
        show_fake_orders: true,
        interval_seconds: 6,
        display_duration_seconds: 4,
        position: "bottom-left",
        animation_style: "slide",
        max_notifications_per_session: 20,
        hide_on_mobile: false,
        hide_on_product_page: false,
        custom_message_template: null,
      },
    });
  } catch (error) {
    console.error("Error fetching sales ticker:", error);
    return NextResponse.json(
      { error: "Failed to fetch sales ticker" },
      { status: 500 }
    );
  }
}

// POST /api/admin/sales-ticker - Create a new fake ticker entry
export async function POST(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { location, product_name } = body;

    if (!location || !product_name) {
      return NextResponse.json(
        { error: "Location and product name are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: entry, error } = await (supabase as any)
      .from("sales_ticker")
      .insert({
        location,
        product_name,
        is_fake: true,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ entry });
  } catch (error) {
    console.error("Error creating sales ticker entry:", error);
    return NextResponse.json(
      { error: "Failed to create sales ticker entry" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/sales-ticker - Update settings or toggle entry
export async function PUT(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const supabase = createServerSupabaseClient();

    // Update settings
    if (body.settings) {
      const {
        enabled,
        show_real_orders,
        show_fake_orders,
        interval_seconds,
        display_duration_seconds,
        position,
        animation_style,
        max_notifications_per_session,
        hide_on_mobile,
        hide_on_product_page,
        custom_message_template,
      } = body.settings;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: existingSettings } = await (supabase as any)
        .from("sales_ticker_settings")
        .select("id")
        .single();

      if (existingSettings) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabase as any)
          .from("sales_ticker_settings")
          .update({
            enabled,
            show_real_orders,
            show_fake_orders,
            interval_seconds,
            display_duration_seconds,
            position,
            animation_style,
            max_notifications_per_session,
            hide_on_mobile,
            hide_on_product_page,
            custom_message_template,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingSettings.id);

        if (error) throw error;
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabase as any)
          .from("sales_ticker_settings")
          .insert({
            enabled,
            show_real_orders,
            show_fake_orders,
            interval_seconds,
            display_duration_seconds,
            position,
            animation_style,
            max_notifications_per_session,
            hide_on_mobile,
            hide_on_product_page,
            custom_message_template,
          });

        if (error) throw error;
      }

      return NextResponse.json({ success: true });
    }

    // Toggle entry active status
    if (body.entryId && typeof body.is_active === "boolean") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from("sales_ticker")
        .update({ is_active: body.is_active })
        .eq("id", body.entryId);

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  } catch (error) {
    console.error("Error updating sales ticker:", error);
    return NextResponse.json(
      { error: "Failed to update sales ticker" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/sales-ticker - Delete a ticker entry
export async function DELETE(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const entryId = searchParams.get("id");

    if (!entryId) {
      return NextResponse.json({ error: "Entry ID required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("sales_ticker")
      .delete()
      .eq("id", entryId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting sales ticker entry:", error);
    return NextResponse.json(
      { error: "Failed to delete sales ticker entry" },
      { status: 500 }
    );
  }
}
