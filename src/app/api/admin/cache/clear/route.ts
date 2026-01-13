import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { revalidatePath } from "next/cache";
import { logAdminAction } from "@/lib/admin/audit-log";
import { clearSettingsCache } from "@/lib/dynamic-config";

// POST /api/admin/cache/clear - Clear all cache
export async function POST() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    // Revalidate all main paths
    const pathsToRevalidate = [
      "/",
      "/shop",
      "/bundles",
      "/products",
      "/account",
      "/cart",
      "/checkout",
      "/admin",
      "/admin/products",
      "/admin/orders",
      "/admin/customers",
      "/admin/categories",
    ];

    let successCount = 0;

    // Revalidate each path
    for (const path of pathsToRevalidate) {
      try {
        revalidatePath(path);
        successCount++;
      } catch {
        // Path might not exist, continue
      }
    }

    // Clear runtime settings cache
    clearSettingsCache();

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "clear_cache",
      targetType: "cache",
      newValue: { pathsCleared: successCount },
    });

    return NextResponse.json({
      success: true,
      message: "Cache cleared successfully",
      pathsCleared: successCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error clearing cache:", error);
    return NextResponse.json(
      { error: "Failed to clear cache" },
      { status: 500 }
    );
  }
}
