import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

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

    const { data: entries, error: entriesError } = await (supabase as any)
      .from("sales_ticker")
      .select("*")
      .order("created_at", { ascending: false });

    if (entriesError) {
      console.error("Error fetching sales ticker entries:", entriesError);
    }

    // Fetch settings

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

      // First, try to get existing settings ID
      const { data: existingRows } = await (supabase as any)
        .from("sales_ticker_settings")
        .select("id")
        .limit(1);

      const existingId = existingRows?.[0]?.id;

      if (existingId) {
        // Update existing row
        const { error: updateError } = await (supabase as any)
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
          .eq("id", existingId);

        if (updateError) {
          console.error("[AdminSalesTicker] Update error:", updateError);
          throw updateError;
        }
      } else {
        // Insert new row
        const { error: insertError } = await (supabase as any)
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

        if (insertError) {
          throw insertError;
        }
      }

      return NextResponse.json({ success: true });
    }

    // Toggle entry active status
    if (body.entryId && typeof body.is_active === "boolean") {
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
