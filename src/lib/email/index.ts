/**
 * Email Service - Resend Integration
 *
 * Centralized email sending logic with error handling, tracking, and templates.
 */

import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";

// Initialize Resend client
const resend = new Resend(process.env.RESEND_API_KEY);

// Supabase client for event tracking
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Email configuration
export const EMAIL_CONFIG = {
  from: process.env.EMAIL_FROM || "Zero Headache <contact@zeroheadache.co>",
  replyTo: "contact@zeroheadache.co",
};

// Email types for tracking
export type EmailType =
  | "welcome"
  | "order_confirmation"
  | "download_links"
  | "abandoned_cart"
  | "post_purchase"
  | "winback"
  | "newsletter"
  | "order_status";

// Event types
export type EmailEventType =
  | "sent"
  | "opened"
  | "clicked"
  | "unsubscribed"
  | "bounced";

// Subscriber source types
export type SubscriberSource = "popup" | "footer" | "checkout" | "signup";

/**
 * Send an email via Resend
 */
export async function sendEmail({
  to,
  subject,
  html,
  react,
  emailType,
  metadata = {},
}: {
  to: string | string[];
  subject: string;
  html?: string;
  react?: React.ReactElement;
  emailType: EmailType;
  metadata?: Record<string, unknown>;
}): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const { data, error } = await resend.emails.send({
      from: EMAIL_CONFIG.from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      react,
      headers: {
        "X-Email-Type": emailType,
      },
    });

    if (error) {
      console.error("Resend error:", error);
      return { success: false, error: error.message };
    }

    // Track the sent event
    await trackEmailEvent(Array.isArray(to) ? to[0] : to, "sent", emailType, {
      messageId: data?.id,
      ...metadata,
    });

    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error("Email send error:", error);
    return { success: false, error: String(error) };
  }
}

/**
 * Track email events
 */
export async function trackEmailEvent(
  email: string,
  eventType: EmailEventType,
  emailType: EmailType,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("email_events").insert({
      email,
      event_type: eventType,
      email_type: emailType,
      metadata,
    });
  } catch (error) {
    console.error("Failed to track email event:", error);
  }
}

/**
 * Add a new email subscriber
 */
export async function addSubscriber({
  email,
  firstName,
  source,
  clerkId,
  tags = [],
}: {
  email: string;
  firstName?: string;
  source: SubscriberSource;
  clerkId?: string;
  tags?: string[];
}): Promise<{ success: boolean; isNew: boolean; error?: string }> {
  try {
    // Check if subscriber exists
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existing } = await (supabase as any)
      .from("email_subscribers")
      .select("id, status")
      .eq("email", email.toLowerCase())
      .single();

    if (existing) {
      // Reactivate if previously unsubscribed
      if (existing.status === "unsubscribed") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any)
          .from("email_subscribers")
          .update({ status: "active", unsubscribed_at: null })
          .eq("id", existing.id);
        return { success: true, isNew: false };
      }
      return { success: true, isNew: false };
    }

    // Add new subscriber
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("email_subscribers").insert({
      email: email.toLowerCase(),
      first_name: firstName,
      source,
      clerk_id: clerkId,
      tags,
    });

    if (error) {
      console.error("Add subscriber error:", error);
      return { success: false, isNew: false, error: error.message };
    }

    return { success: true, isNew: true };
  } catch (error) {
    console.error("Add subscriber error:", error);
    return { success: false, isNew: false, error: String(error) };
  }
}

/**
 * Unsubscribe an email
 */
export async function unsubscribeEmail(
  email: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from("email_subscribers")
      .update({
        status: "unsubscribed",
        unsubscribed_at: new Date().toISOString(),
        metadata: { unsubscribe_reason: reason },
      })
      .eq("email", email.toLowerCase());

    if (error) {
      return { success: false, error: error.message };
    }

    // Track unsubscribe event
    await trackEmailEvent(email, "unsubscribed", "newsletter", { reason });

    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Get subscriber by email
 */
export async function getSubscriber(email: string) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("email_subscribers")
      .select("*")
      .eq("email", email.toLowerCase())
      .single();

    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Get email analytics
 */
export async function getEmailStats() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: subscribers } = await (supabase as any)
      .from("email_subscribers")
      .select("status", { count: "exact" });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: events } = await (supabase as any)
      .from("email_events")
      .select("event_type", { count: "exact" });

    const activeCount =
      subscribers?.filter((s: { status: string }) => s.status === "active")
        .length || 0;
    const unsubscribedCount =
      subscribers?.filter(
        (s: { status: string }) => s.status === "unsubscribed"
      ).length || 0;
    const sentCount =
      events?.filter((e: { event_type: string }) => e.event_type === "sent")
        .length || 0;
    const openedCount =
      events?.filter((e: { event_type: string }) => e.event_type === "opened")
        .length || 0;

    return {
      totalSubscribers: subscribers?.length || 0,
      activeSubscribers: activeCount,
      unsubscribed: unsubscribedCount,
      emailsSent: sentCount,
      emailsOpened: openedCount,
      openRate:
        sentCount > 0 ? ((openedCount / sentCount) * 100).toFixed(1) : "0",
    };
  } catch (error) {
    console.error("Get stats error:", error);
    return null;
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
