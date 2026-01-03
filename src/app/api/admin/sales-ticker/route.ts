import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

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

    // Fetch settings - use order + limit to handle potential duplicates
    const { data: settingsRows, error: settingsError } = await (supabase as any)
      .from("sales_ticker_settings")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (settingsError) {
      console.error("Error fetching sales ticker settings:", settingsError);
    }

    const settings = settingsRows?.[0] || null;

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

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_ticker_entry",
      targetType: "sales_ticker",
      targetId: entry.id,
      newValue: { location, product_name },
    });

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

      console.log("[SalesTicker] Saving settings:", { enabled, position });

      // CRITICAL: First, clean up ALL duplicate rows - there should only be ONE row
      // This fixes the phantom save bug caused by multiple rows existing
      const { data: allRows, error: fetchAllError } = await (supabase as any)
        .from("sales_ticker_settings")
        .select("id, updated_at")
        .order("updated_at", { ascending: false });

      if (fetchAllError) {
        console.error("[SalesTicker] Error fetching rows:", fetchAllError);
        throw new Error(`Failed to fetch settings: ${fetchAllError.message}`);
      }

      console.log("[SalesTicker] Found", allRows?.length || 0, "existing rows");

      // If there are multiple rows, delete all and insert fresh
      // If there's one row, update it
      // If there are no rows, insert new

      if (allRows && allRows.length > 1) {
        // DELETE all rows - we'll insert a fresh one
        console.log(
          "[SalesTicker] Cleaning up",
          allRows.length,
          "duplicate rows"
        );
        const { error: deleteError } = await (supabase as any)
          .from("sales_ticker_settings")
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000"); // Delete all rows

        if (deleteError) {
          console.error(
            "[SalesTicker] Error deleting duplicates:",
            deleteError
          );
          throw new Error(
            `Failed to cleanup duplicates: ${deleteError.message}`
          );
        }

        // Now insert the single correct row
        const { data: insertData, error: insertError } = await (supabase as any)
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
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (insertError) {
          console.error("[SalesTicker] Error inserting:", insertError);
          throw new Error(`Failed to save settings: ${insertError.message}`);
        }

        console.log(
          "[SalesTicker] Cleaned up duplicates and inserted:",
          insertData
        );

        // Log audit action
        await logAdminAction({
          adminEmail: adminContext.email,
          adminId: adminContext.userId,
          action: "update_sales_ticker_settings",
          targetType: "sales_ticker_settings",
          newValue: body.settings,
        });

        return NextResponse.json({ success: true, savedSettings: insertData });
      }

      if (allRows && allRows.length === 1) {
        // Single row exists - update it
        const existingId = allRows[0].id;
        const { data: updateData, error: updateError } = await (supabase as any)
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
          .eq("id", existingId)
          .select()
          .single();

        if (updateError) {
          console.error("[SalesTicker] Update error:", updateError);
          throw new Error(`Failed to update settings: ${updateError.message}`);
        }

        console.log("[SalesTicker] Updated settings:", updateData);

        // Log audit action
        await logAdminAction({
          adminEmail: adminContext.email,
          adminId: adminContext.userId,
          action: "update_sales_ticker_settings",
          targetType: "sales_ticker_settings",
          newValue: body.settings,
        });

        return NextResponse.json({ success: true, savedSettings: updateData });
      }

      // No rows exist - insert new
      const { data: insertData, error: insertError } = await (supabase as any)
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
        })
        .select()
        .single();

      if (insertError) {
        console.error("[SalesTicker] Insert error:", insertError);
        throw new Error(`Failed to insert settings: ${insertError.message}`);
      }

      console.log("[SalesTicker] Inserted new settings:", insertData);

      // Log audit action
      await logAdminAction({
        adminEmail: adminContext.email,
        adminId: adminContext.userId,
        action: "update_sales_ticker_settings",
        targetType: "sales_ticker_settings",
        newValue: body.settings,
      });

      return NextResponse.json({ success: true, savedSettings: insertData });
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

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_ticker_entry",
      targetType: "sales_ticker",
      targetId: entryId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting sales ticker entry:", error);
    return NextResponse.json(
      { error: "Failed to delete sales ticker entry" },
      { status: 500 }
    );
  }
}
