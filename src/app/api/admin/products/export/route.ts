import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/admin/products/export - Export products as CSV
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin
    const authRes = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/admin/auth`,
      {
        headers: { Cookie: `__session=${userId}` },
      }
    );

    const supabase = createServerSupabaseClient();

    // Fetch all products
    const { data: products, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    if (!products || products.length === 0) {
      return NextResponse.json(
        { error: "No products to export" },
        { status: 404 }
      );
    }

    // Define CSV columns
    const columns = [
      "id",
      "name",
      "slug",
      "description",
      "short_description",
      "price",
      "original_price",
      "category",
      "category_label",
      "format",
      "format_label",
      "image_url",
      "featured",
      "bestseller",
      "is_subscriber_exclusive",
      "is_active",
      "paddle_price_id",
      "download_url",
      "created_at",
    ];

    // Create CSV header
    const csvHeader = columns.join(",");

    // Create CSV rows
    const csvRows = products.map((product) => {
      const productRecord = product as Record<string, unknown>;
      return columns
        .map((col) => {
          const value = productRecord[col];

          // Handle null/undefined
          if (value === null || value === undefined) {
            return "";
          }

          // Handle booleans
          if (typeof value === "boolean") {
            return value ? "true" : "false";
          }

          // Handle strings with commas or quotes
          if (typeof value === "string") {
            // Escape quotes and wrap in quotes if contains comma
            if (
              value.includes(",") ||
              value.includes('"') ||
              value.includes("\n")
            ) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          }

          return String(value);
        })
        .join(",");
    });

    // Combine header and rows
    const csvContent = [csvHeader, ...csvRows].join("\n");

    // Return as downloadable CSV
    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename=products-export-${new Date().toISOString().split("T")[0]}.csv`,
      },
    });
  } catch (error) {
    console.error("Error exporting products:", error);
    return NextResponse.json(
      { error: "Failed to export products" },
      { status: 500 }
    );
  }
}
