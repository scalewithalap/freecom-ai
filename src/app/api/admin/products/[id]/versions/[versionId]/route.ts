import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/products/[id]/versions/[versionId] - Get a specific version
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  try {
    const adminContext = await verifyAdmin();
    if (!adminContext || !adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { versionId } = await params;
    const supabase = createServerSupabaseClient();

    const { data: version, error } = await (supabase as any)
      .from("product_versions")
      .select("*")
      .eq("id", versionId)
      .single();

    if (error || !version) {
      return NextResponse.json({ error: "Version not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      version,
    });
  } catch (error) {
    console.error("Error fetching product version:", error);
    return NextResponse.json(
      { error: "Failed to fetch version" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/products/[id]/versions/[versionId] - Update a version
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  try {
    const adminContext = await verifyAdmin();
    if (!adminContext || !adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id: productId, versionId } = await params;
    const body = await request.json();

    const {
      version_label,
      download_url,
      file_size_bytes,
      file_name,
      changelog,
      is_major_update,
      set_as_current,
    } = body;

    const supabase = createServerSupabaseClient();

    // Build update object
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (version_label !== undefined) updateData.version_label = version_label;
    if (download_url !== undefined) updateData.download_url = download_url;
    if (file_size_bytes !== undefined)
      updateData.file_size_bytes = file_size_bytes;
    if (file_name !== undefined) updateData.file_name = file_name;
    if (changelog !== undefined) updateData.changelog = changelog;
    if (is_major_update !== undefined)
      updateData.is_major_update = is_major_update;

    // Handle setting as current version
    if (set_as_current === true) {
      // Unset all other versions first
      await (supabase as any)
        .from("product_versions")
        .update({ is_current: false, updated_at: new Date().toISOString() })
        .eq("product_id", productId);

      updateData.is_current = true;

      // Also update the product's main download_url
      const { data: version } = await (supabase as any)
        .from("product_versions")
        .select("download_url")
        .eq("id", versionId)
        .single();

      if (version) {
        await (supabase as any)
          .from("products")
          .update({
            download_url: download_url || version.download_url,
            updated_at: new Date().toISOString(),
          })
          .eq("id", productId);
      }
    }

    const { data: updatedVersion, error } = await (supabase as any)
      .from("product_versions")
      .update(updateData)
      .eq("id", versionId)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_product_version",
      targetType: "product_version",
      targetId: versionId,
      newValue: updateData,
    });

    return NextResponse.json({
      success: true,
      version: updatedVersion,
    });
  } catch (error) {
    console.error("Error updating product version:", error);
    return NextResponse.json(
      { error: "Failed to update version" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/products/[id]/versions/[versionId] - Delete a version
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  try {
    const adminContext = await verifyAdmin();
    if (!adminContext || !adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { versionId } = await params;
    const supabase = createServerSupabaseClient();

    // Check if this is the current version
    const { data: version } = await (supabase as any)
      .from("product_versions")
      .select("is_current, product_id")
      .eq("id", versionId)
      .single();

    if (version?.is_current) {
      return NextResponse.json(
        {
          error:
            "Cannot delete the current version. Set another version as current first.",
        },
        { status: 400 }
      );
    }

    // Delete the version
    const { error } = await (supabase as any)
      .from("product_versions")
      .delete()
      .eq("id", versionId);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_product_version",
      targetType: "product_version",
      targetId: versionId,
    });

    return NextResponse.json({
      success: true,
      message: "Version deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting product version:", error);
    return NextResponse.json(
      { error: "Failed to delete version" },
      { status: 500 }
    );
  }
}
