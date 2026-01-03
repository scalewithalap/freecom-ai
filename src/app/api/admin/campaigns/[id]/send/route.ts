import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail, trackEmailEvent } from "@/lib/email";
import { logAdminAction } from "@/lib/admin/audit-log";

interface Params {
  params: Promise<{ id: string }>;
}

interface Subscriber {
  id: string;
  email: string;
  first_name: string | null;
  tags: string[];
}

interface Variant {
  id: string;
  variant_name: string;
  subject: string | null;
  preview_text: string | null;
  html_content: string | null;
  allocation_percent: number;
}

// POST /api/admin/campaigns/[id]/send - Send campaign to subscribers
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

    if (campaign.status === "sent" || campaign.status === "sending") {
      return NextResponse.json(
        { error: "Campaign has already been sent" },
        { status: 400 }
      );
    }

    // Get variants for A/B test
    let variants: Variant[] = [];
    if (campaign.campaign_type === "ab-test") {
      const { data: variantData } = await (supabase as any)
        .from("email_campaign_variants")
        .select("*")
        .eq("campaign_id", id)
        .order("variant_name");
      variants = variantData || [];
    }

    // Get subscribers based on segment filter

    let subscriberQuery = (supabase as any)
      .from("email_subscribers")
      .select("id, email, first_name, tags")
      .eq("status", "active");

    // Apply segment filters
    const segmentFilter = campaign.segment_filter || {};
    if (segmentFilter.tags && segmentFilter.tags.length > 0) {
      subscriberQuery = subscriberQuery.overlaps("tags", segmentFilter.tags);
    }

    const { data: subscribers, error: subError } = await subscriberQuery;

    if (subError) {
      console.error("Error fetching subscribers:", subError);
      return NextResponse.json(
        { error: "Failed to fetch subscribers" },
        { status: 500 }
      );
    }

    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json(
        { error: "No subscribers match the segment criteria" },
        { status: 400 }
      );
    }

    // Update campaign status to sending

    await (supabase as any)
      .from("email_campaigns")
      .update({
        status: "sending",
        total_recipients: subscribers.length,
      })
      .eq("id", id);

    // Send emails
    let sentCount = 0;
    const errors: string[] = [];

    for (const subscriber of subscribers as Subscriber[]) {
      try {
        let emailSubject = campaign.subject;
        let emailContent = campaign.html_content;
        let variantId: string | null = null;

        // For A/B tests, select variant based on allocation
        if (campaign.campaign_type === "ab-test" && variants.length > 0) {
          const selectedVariant = selectVariant(variants);
          if (selectedVariant) {
            emailSubject = selectedVariant.subject || campaign.subject;
            emailContent =
              selectedVariant.html_content || campaign.html_content;
            variantId = selectedVariant.id;
          }
        }

        // Personalize content
        const personalizedContent = personalizeContent(
          emailContent || "",
          subscriber
        );

        // Send email
        const result = await sendEmail({
          to: subscriber.email,
          subject: emailSubject,
          html: personalizedContent,
          emailType: "campaign",
          metadata: {
            campaign_id: id,
            variant_id: variantId,
            subscriber_id: subscriber.id,
          },
        });

        if (result.success) {
          sentCount++;

          // Track campaign-specific event
          await trackEmailEvent(subscriber.email, "sent", "campaign", {
            campaign_id: id,
            variant_id: variantId,
            message_id: result.messageId,
          });

          // Update variant sent count
          if (variantId) {
            await (supabase as any).rpc("increment_variant_sent", {
              variant_id: variantId,
            });
          }
        } else {
          errors.push(`${subscriber.email}: ${result.error}`);
        }
      } catch (err) {
        errors.push(`${subscriber.email}: ${String(err)}`);
      }
    }

    // Update campaign status to sent

    await (supabase as any)
      .from("email_campaigns")
      .update({
        status: "sent",
        sent_at: new Date().toISOString(),
        sent_count: sentCount,
      })
      .eq("id", id);

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "send_campaign",
      targetType: "campaign",
      targetId: id,
      newValue: { sent: sentCount, total: subscribers.length },
    });

    return NextResponse.json({
      success: true,
      sent: sentCount,
      total: subscribers.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Error sending campaign:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// Helper: Select variant based on allocation percentages
function selectVariant(variants: Variant[]): Variant | null {
  if (variants.length === 0) return null;

  const random = Math.random() * 100;
  let cumulative = 0;

  for (const variant of variants) {
    cumulative += variant.allocation_percent;
    if (random <= cumulative) {
      return variant;
    }
  }

  return variants[0]; // Fallback to first variant
}

// Helper: Personalize email content with subscriber data
function personalizeContent(content: string, subscriber: Subscriber): string {
  let personalized = content;

  // Replace placeholders
  personalized = personalized.replace(
    /\{\{first_name\}\}/gi,
    subscriber.first_name || "there"
  );
  personalized = personalized.replace(/\{\{email\}\}/gi, subscriber.email);

  // Add unsubscribe link if not present
  if (!personalized.includes("unsubscribe")) {
    const unsubscribeLink = `${process.env.NEXT_PUBLIC_APP_URL}/api/email/unsubscribe?email=${encodeURIComponent(subscriber.email)}`;
    personalized += `<p style="text-align: center; font-size: 12px; color: #999; margin-top: 32px;">
      <a href="${unsubscribeLink}" style="color: #999;">Unsubscribe</a>
    </p>`;
  }

  return personalized;
}
