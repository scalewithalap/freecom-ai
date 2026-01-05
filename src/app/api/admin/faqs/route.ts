import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/faqs - List all FAQs with their categories
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createServerSupabaseClient();

    // Fetch all FAQs with category info
    // Note: Using 'any' cast since faq tables are not in generated types yet
    const { data: faqs, error } = await (
      supabase as unknown as {
        from: (table: string) => {
          select: (query: string) => {
            order: (
              column: string,
              options: { ascending: boolean }
            ) => Promise<{ data: unknown[]; error: Error | null }>;
          };
        };
      }
    )
      .from("faqs")
      .select(
        `
        *,
        category:faq_categories(id, name, slug, icon)
      `
      )
      .order("display_order", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ faqs: faqs || [] });
  } catch (error) {
    console.error("Error fetching FAQs:", error);
    return NextResponse.json(
      { error: "Failed to fetch FAQs" },
      { status: 500 }
    );
  }
}

// POST /api/admin/faqs - Create a new FAQ
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      category_id,
      question,
      answer,
      display_order = 0,
      is_featured = false,
      is_active = true,
    } = body;

    // Validate required fields
    if (!question || !answer) {
      return NextResponse.json(
        { error: "Question and answer are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Note: Using 'any' cast since faq tables are not in generated types yet
    const { data: faq, error } = await (supabase as any)
      .from("faqs")
      .insert({
        category_id: category_id || null,
        question,
        answer,
        display_order,
        is_featured,
        is_active,
      })
      .select(
        `
        *,
        category:faq_categories(id, name, slug, icon)
      `
      )
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_faq",
      targetType: "faq",
      targetId: faq.id,
      newValue: { question, category_id },
    });

    return NextResponse.json({ success: true, faq });
  } catch (error) {
    console.error("Error creating FAQ:", error);
    return NextResponse.json(
      { error: "Failed to create FAQ" },
      { status: 500 }
    );
  }
}
