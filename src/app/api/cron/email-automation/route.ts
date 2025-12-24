import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail, trackEmailEvent } from "@/lib/email";
import { ReengagementEmail } from "@/lib/email/templates/reengagement";

// Cron secret for authentication
const CRON_SECRET = process.env.CRON_SECRET;

// Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface Trigger {
  id: string;
  name: string;
  trigger_type: string;
  conditions: {
    days_inactive?: number;
    days_since_churn?: number;
    min_order_value?: number;
  };
  template_id: string | null;
  email_subject: string | null;
  email_content: string | null;
  delay_hours: number;
  segment_filter: Record<string, unknown>;
  is_active: boolean;
  total_sent: number;
}

interface DripEnrollment {
  id: string;
  drip_campaign_id: string;
  email: string;
  current_step: number;
  status: string;
  next_send_at: string;
}

interface DripStep {
  id: string;
  drip_campaign_id: string;
  step_order: number;
  step_name: string | null;
  subject: string;
  html_content: string | null;
}

interface CustomerSegment {
  user_id: string;
  email?: string;
  tags: string[];
  last_purchase_at: string | null;
}

interface Subscriber {
  id: string;
  email: string;
  first_name: string | null;
  subscribed_at: string;
}

interface Product {
  name: string;
  price: number;
  slug: string;
}

// POST /api/cron/email-automation - Process workflows, triggers, and drip campaigns
export async function POST(req: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = req.headers.get("authorization");
    if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const results = {
      triggers: { processed: 0, sent: 0 },
      drips: { processed: 0, sent: 0 },
      scheduled: { processed: 0, sent: 0 },
    };

    // 1. Process trigger-based workflows
    await processWorkflows(results);

    // 2. Process drip campaign enrollments
    await processDripEnrollments(results);

    // 3. Process scheduled campaigns
    await processScheduledCampaigns(results);

    return NextResponse.json({
      success: true,
      ...results,
      executedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Cron error:", error);
    return NextResponse.json({ error: "Cron job failed" }, { status: 500 });
  }
}

// GET endpoint for Vercel Cron
export async function GET(req: NextRequest) {
  return POST(req);
}

// Process trigger-based workflows
async function processWorkflows(results: {
  triggers: { processed: number; sent: number };
}) {
  const { data: triggers } = await (supabase as any)
    .from("email_triggers")
    .select("*")
    .eq("is_active", true);

  if (!triggers) return;

  for (const trigger of triggers as Trigger[]) {
    results.triggers.processed++;

    try {
      let subscribers: { email: string; first_name?: string | null }[] = [];

      switch (trigger.trigger_type) {
        case "inactivity":
          subscribers = await getInactiveSubscribers(
            trigger.conditions.days_inactive || 30
          );
          break;
        case "win_back":
          subscribers = await getChurnedSubscribers(
            trigger.conditions.days_since_churn || 90
          );
          break;
        case "new_subscriber":
          subscribers = await getNewSubscribers(1); // Last 24 hours
          break;
        default:
          continue;
      }

      // Send emails to matching subscribers
      for (const sub of subscribers) {
        const sent = await sendTriggerEmail(trigger, sub.email, sub.first_name);
        if (sent) {
          results.triggers.sent++;
        }
      }

      // Update last run

      await (supabase as any)
        .from("email_triggers")
        .update({
          last_run_at: new Date().toISOString(),
          total_sent: trigger.total_sent + results.triggers.sent,
        })
        .eq("id", trigger.id);
    } catch (err) {
      console.error(`Error processing trigger ${trigger.id}:`, err);
    }
  }
}

// Process drip campaign enrollments
async function processDripEnrollments(results: {
  drips: { processed: number; sent: number };
}) {
  const now = new Date().toISOString();

  // Get enrollments due for sending

  const { data: enrollments } = await (supabase as any)
    .from("email_drip_enrollments")
    .select("*")
    .eq("status", "active")
    .lte("next_send_at", now);

  if (!enrollments) return;

  for (const enrollment of enrollments as DripEnrollment[]) {
    results.drips.processed++;

    try {
      // Get the next step

      const { data: step } = await (supabase as any)
        .from("email_drip_steps")
        .select("*")
        .eq("drip_campaign_id", enrollment.drip_campaign_id)
        .eq("step_order", enrollment.current_step + 1)
        .single();

      if (!step) {
        // No more steps, mark as completed

        await (supabase as any)
          .from("email_drip_enrollments")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("id", enrollment.id);
        continue;
      }

      // Send the email
      const result = await sendEmail({
        to: enrollment.email,
        subject: step.subject,
        html: step.html_content || "",
        emailType: "drip",
        metadata: {
          drip_campaign_id: enrollment.drip_campaign_id,
          drip_step_id: step.id,
          enrollment_id: enrollment.id,
        },
      });

      if (result.success) {
        results.drips.sent++;

        // Track event
        await trackEmailEvent(enrollment.email, "sent", "drip", {
          drip_campaign_id: enrollment.drip_campaign_id,
          drip_step_id: step.id,
        });

        // Update step stats

        await (supabase as any)
          .from("email_drip_steps")
          .update({ sent_count: step.sent_count + 1 })
          .eq("id", step.id);

        // Get the next step to calculate next_send_at

        const { data: nextStepData } = await (supabase as any)
          .from("email_drip_steps")
          .select("delay_days, delay_hours")
          .eq("drip_campaign_id", enrollment.drip_campaign_id)
          .eq("step_order", enrollment.current_step + 2)
          .single();

        let nextSendAt = null;
        if (nextStepData) {
          const nextDate = new Date();
          nextDate.setDate(nextDate.getDate() + (nextStepData.delay_days || 0));
          nextDate.setHours(
            nextDate.getHours() + (nextStepData.delay_hours || 0)
          );
          nextSendAt = nextDate.toISOString();
        }

        // Update enrollment

        await (supabase as any)
          .from("email_drip_enrollments")
          .update({
            current_step: enrollment.current_step + 1,
            last_sent_at: new Date().toISOString(),
            next_send_at: nextSendAt,
            status: nextSendAt ? "active" : "completed",
            completed_at: nextSendAt ? null : new Date().toISOString(),
          })
          .eq("id", enrollment.id);
      }
    } catch (err) {
      console.error(`Error processing drip enrollment ${enrollment.id}:`, err);
    }
  }
}

// Process scheduled campaigns
async function processScheduledCampaigns(results: {
  scheduled: { processed: number; sent: number };
}) {
  const now = new Date().toISOString();

  // Get campaigns due for sending

  const { data: campaigns } = await (supabase as any)
    .from("email_campaigns")
    .select("*")
    .eq("status", "scheduled")
    .lte("scheduled_at", now);

  if (!campaigns) return;

  for (const campaign of campaigns) {
    results.scheduled.processed++;

    // Trigger the send endpoint internally
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/admin/campaigns/${campaign.id}/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${CRON_SECRET}`,
          },
        }
      );

      if (response.ok) {
        results.scheduled.sent++;
      }
    } catch (err) {
      console.error(`Error sending scheduled campaign ${campaign.id}:`, err);
    }
  }
}

// Helper: Get inactive subscribers
async function getInactiveSubscribers(
  daysInactive: number
): Promise<{ email: string; first_name?: string | null }[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysInactive);

  // Get subscribers with no recent activity

  const { data: segments } = await (supabase as any)
    .from("customer_segments")
    .select("user_id, email, last_purchase_at")
    .lt("last_purchase_at", cutoffDate.toISOString())
    .contains("tags", ["at-risk"]);

  if (!segments) return [];

  // Get subscriber emails
  const userIds = segments.map((s: CustomerSegment) => s.user_id);

  const { data: subscribers } = await (supabase as any)
    .from("email_subscribers")
    .select("email, first_name")
    .eq("status", "active")
    .in("clerk_id", userIds);

  return subscribers || [];
}

// Helper: Get churned subscribers (for win-back)
async function getChurnedSubscribers(
  daysSinceChurn: number
): Promise<{ email: string; first_name?: string | null }[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysSinceChurn);

  // Get cancelled subscriptions

  const { data: subscriptions } = await (supabase as any)
    .from("subscriptions")
    .select("customer_id, cancelled_at")
    .eq("status", "cancelled")
    .gt("cancelled_at", cutoffDate.toISOString());

  if (!subscriptions || subscriptions.length === 0) return [];

  // Get customer emails
  const customerIds = subscriptions.map(
    (s: { customer_id: string }) => s.customer_id
  );

  const { data: customers } = await (supabase as any)
    .from("customers")
    .select("email, clerk_id")
    .in("id", customerIds);

  if (!customers) return [];

  // Get subscriber details
  const clerkIds = customers.map((c: { clerk_id: string }) => c.clerk_id);

  const { data: subscribers } = await (supabase as any)
    .from("email_subscribers")
    .select("email, first_name")
    .eq("status", "active")
    .in("clerk_id", clerkIds);

  return subscribers || [];
}

// Helper: Get new subscribers
async function getNewSubscribers(
  hoursAgo: number
): Promise<{ email: string; first_name?: string | null }[]> {
  const cutoffDate = new Date();
  cutoffDate.setHours(cutoffDate.getHours() - hoursAgo);

  const { data: subscribers } = await (supabase as any)
    .from("email_subscribers")
    .select("email, first_name")
    .eq("status", "active")
    .gt("subscribed_at", cutoffDate.toISOString());

  return subscribers || [];
}

// Helper: Send trigger email
async function sendTriggerEmail(
  trigger: Trigger,
  email: string,
  firstName?: string | null
): Promise<boolean> {
  try {
    // Get featured products for reengagement emails

    const { data: products } = await (supabase as any)
      .from("products")
      .select("name, price, slug")
      .eq("is_active", true)
      .limit(3);

    const featuredProducts = (products || []).map((p: Product) => ({
      name: p.name,
      price: p.price,
      url: `${process.env.NEXT_PUBLIC_APP_URL || "https://zeroheadache.co"}/products/${p.slug}`,
    }));

    // Determine email content
    const subject = trigger.email_subject || "We miss you!";
    let html: string | undefined = trigger.email_content || undefined;
    let react = undefined;

    // Use template if specified
    if (
      trigger.template_id === "reengagement" ||
      trigger.trigger_type === "inactivity"
    ) {
      react = ReengagementEmail({
        recipientName: firstName || undefined,
        daysSinceLastPurchase: trigger.conditions.days_inactive || 30,
        featuredProducts,
        discountCode: "COMEBACK15",
        discountPercent: 15,
      });
      html = undefined;
    }

    const result = await sendEmail({
      to: email,
      subject,
      html,
      react,
      emailType:
        trigger.trigger_type === "win_back" ? "win_back" : "reengagement",
      metadata: {
        trigger_id: trigger.id,
        trigger_type: trigger.trigger_type,
      },
    });

    if (result.success) {
      await trackEmailEvent(email, "sent", "reengagement", {
        trigger_id: trigger.id,
      });
    }

    return result.success;
  } catch (err) {
    console.error(`Error sending trigger email to ${email}:`, err);
    return false;
  }
}
