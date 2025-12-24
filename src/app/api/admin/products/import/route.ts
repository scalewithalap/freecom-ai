/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { v4 as uuidv4 } from "uuid";

interface ProductRow {
  name: string;
  slug?: string;
  description?: string;
  short_description?: string;
  price: number;
  original_price?: number;
  category?: string;
  category_label?: string;
  format?: string;
  format_label?: string;
  image_url?: string;
  featured?: boolean;
  bestseller?: boolean;
  is_subscriber_exclusive?: boolean;
  is_active?: boolean;
  paddle_price_id?: string;
  download_url?: string;
}

// POST /api/admin/products/import - Import products from CSV
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const text = await file.text();
    const lines = text.split("\n").filter((line) => line.trim());

    if (lines.length < 2) {
      return NextResponse.json(
        { error: "CSV must have header and at least one data row" },
        { status: 400 }
      );
    }

    // Parse header
    const header = parseCSVLine(lines[0]);
    const nameIndex = header.findIndex((h) => h.toLowerCase() === "name");
    const priceIndex = header.findIndex((h) => h.toLowerCase() === "price");

    if (nameIndex === -1 || priceIndex === -1) {
      return NextResponse.json(
        { error: "CSV must have 'name' and 'price' columns" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Parse data rows
    const products: ProductRow[] = [];
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = parseCSVLine(lines[i]);
        const row: Record<string, string> = {};

        header.forEach((col, idx) => {
          row[col.toLowerCase().trim()] = values[idx] || "";
        });

        const name = row.name?.trim();
        const price = parseFloat(row.price);

        if (!name) {
          errors.push(`Row ${i + 1}: Missing name`);
          continue;
        }

        if (isNaN(price) || price < 0) {
          errors.push(`Row ${i + 1}: Invalid price`);
          continue;
        }

        // Generate slug if not provided
        const slug =
          row.slug?.trim() ||
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");

        products.push({
          name,
          slug: slug + "-" + uuidv4().slice(0, 8),
          description: row.description || "",
          short_description:
            row.short_description || row.description?.slice(0, 100) || "",
          price,
          original_price: row.original_price
            ? parseFloat(row.original_price)
            : undefined,
          category: row.category || "templates",
          category_label: row.category_label || row.category || "Templates",
          format: row.format || "figma",
          format_label: row.format_label || row.format || "Figma",
          image_url: row.image_url || undefined,
          featured: row.featured?.toLowerCase() === "true",
          bestseller: row.bestseller?.toLowerCase() === "true",
          is_subscriber_exclusive:
            row.is_subscriber_exclusive?.toLowerCase() === "true",
          is_active: row.is_active?.toLowerCase() !== "false",
          paddle_price_id: row.paddle_price_id || "",
          download_url: row.download_url || "",
        });
      } catch (rowError) {
        errors.push(`Row ${i + 1}: Parse error`);
      }
    }

    if (products.length === 0) {
      return NextResponse.json(
        { error: "No valid products to import", errors },
        { status: 400 }
      );
    }

    // Insert products
    const { error: insertError } = await (supabase as any)
      .from("products")
      .insert(products);

    if (insertError) {
      throw insertError;
    }

    return NextResponse.json({
      success: true,
      count: products.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Error importing products:", error);
    return NextResponse.json(
      { error: "Failed to import products" },
      { status: 500 }
    );
  }
}

// Parse a CSV line respecting quoted fields
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i++;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}
