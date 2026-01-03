import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/products/[id]/versions - List all versions for a product
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminContext = await verifyAdmin();
    if (!adminContext || !adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id: productId } = await params;
    const supabase = createServerSupabaseClient();

    const { data: versions, error } = await (supabase as any)
      .from("product_versions")
      .select("*")
      .eq("product_id", productId)
      .order("released_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      versions: versions || [],
    });
  } catch (error) {
    console.error("Error fetching product versions:", error);
    return NextResponse.json(
      { error: "Failed to fetch versions" },
      { status: 500 }
    );
  }
}

// POST /api/admin/products/[id]/versions - Create a new version
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminContext = await verifyAdmin();
    if (!adminContext || !adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id: productId } = await params;
    const body = await request.json();

    const {
      version_number,
      version_label,
      download_url,
      file_size_bytes,
      file_name,
      changelog,
      is_major_update = false,
      set_as_current = true,
    } = body;

    // Validation
    if (!version_number || !download_url) {
      return NextResponse.json(
        { error: "Version number and download URL are required" },
        { status: 400 }
      );
    }

    // Validate semantic versioning format
    const versionRegex = /^\d+\.\d+(\.\d+)?$/;
    if (!versionRegex.test(version_number)) {
      return NextResponse.json(
        {
          error:
            "Version number must be in format X.Y or X.Y.Z (e.g., 1.0 or 1.0.0)",
        },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // If setting as current, unset all other versions first
    if (set_as_current) {
      await (supabase as any)
        .from("product_versions")
        .update({ is_current: false, updated_at: new Date().toISOString() })
        .eq("product_id", productId);
    }

    // Create the new version
    const { data: newVersion, error } = await (supabase as any)
      .from("product_versions")
      .insert({
        product_id: productId,
        version_number,
        version_label: version_label || null,
        download_url,
        file_size_bytes: file_size_bytes || null,
        file_name: file_name || null,
        changelog: changelog || null,
        is_current: set_as_current,
        is_major_update,
        released_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        // Unique constraint violation
        return NextResponse.json(
          {
            error: `Version ${version_number} already exists for this product`,
          },
          { status: 409 }
        );
      }
      throw error;
    }

    // If set_as_current, also update the product's download_url to point to this version
    if (set_as_current) {
      await (supabase as any)
        .from("products")
        .update({
          download_url: download_url,
          updated_at: new Date().toISOString(),
        })
        .eq("id", productId);
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_product_version",
      targetType: "product_version",
      targetId: newVersion.id,
      newValue: { product_id: productId, version_number },
    });

    return NextResponse.json({
      success: true,
      version: newVersion,
    });
  } catch (error) {
    console.error("Error creating product version:", error);
    return NextResponse.json(
      { error: "Failed to create version" },
      { status: 500 }
    );
  }
}
