import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { logAdminAction } from "@/lib/admin/audit-log";

interface Params {
  params: Promise<{ id: string }>;
}

// POST /api/admin/campaigns/[id]/test - Send test email
export async function POST(req: NextRequest, { params }: Params) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { test_emails, variant_id } = body;

    if (
      !test_emails ||
      !Array.isArray(test_emails) ||
      test_emails.length === 0
    ) {
      return NextResponse.json(
        { error: "At least one test email is required" },
        { status: 400 }
      );
    }

    // Limit test emails
    if (test_emails.length > 5) {
      return NextResponse.json(
        { error: "Maximum 5 test emails allowed" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get campaign

    const { data: campaign, error: campaignError } = await (supabase as any)
      .from("email_campaigns")
      .select("*")
      .eq("id", id)
      .single();

    if (campaignError || !campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    let emailSubject = campaign.subject;
    let emailContent = campaign.html_content;

    // If variant_id provided, use variant content
    if (variant_id) {
      const { data: variant } = await (supabase as any)
        .from("email_campaign_variants")
        .select("*")
        .eq("id", variant_id)
        .single();

      if (variant) {
        emailSubject = variant.subject || campaign.subject;
        emailContent = variant.html_content || campaign.html_content;
      }
    }

    // Add [TEST] prefix to subject
    emailSubject = `[TEST] ${emailSubject}`;

    // Personalize with test data
    const personalizedContent = (emailContent || "")
      .replace(/\{\{first_name\}\}/gi, "Test User")
      .replace(/\{\{email\}\}/gi, "test@example.com");

    // Send test emails
    const results: { email: string; success: boolean; error?: string }[] = [];

    for (const email of test_emails) {
      try {
        const result = await sendEmail({
          to: email,
          subject: emailSubject,
          html: personalizedContent,
          emailType: "campaign",
          metadata: {
            campaign_id: id,
            is_test: true,
          },
        });

        results.push({
          email,
          success: result.success,
          error: result.error,
        });
      } catch (err) {
        results.push({
          email,
          success: false,
          error: String(err),
        });
      }
    }

    const successCount = results.filter((r) => r.success).length;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "test_campaign",
      targetType: "campaign",
      targetId: id,
      newValue: { test_emails, sent: successCount },
    });

    return NextResponse.json({
      success: successCount > 0,
      sent: successCount,
      total: test_emails.length,
      results,
    });
  } catch (error) {
    console.error("Error sending test:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
