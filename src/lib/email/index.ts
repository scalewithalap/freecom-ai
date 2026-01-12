/**
 * Email Service - AWS SES Integration
 *
 * Centralized email sending logic with error handling, tracking, and templates.
 */

import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { render } from "@react-email/render";
import { createClient } from "@supabase/supabase-js";
import { siteConfig } from "@/lib/site-config";

// Initialize AWS SES client
const sesClient = new SESClient({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

// Supabase client for event tracking
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Email configuration - uses centralized siteConfig
export const EMAIL_CONFIG = {
  from: siteConfig.email.from,
  replyTo: siteConfig.email.replyTo,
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
  | "order_status"
  | "campaign"
  | "drip"
  | "segmented_newsletter"
  | "reengagement"
  | "win_back"
  | "gift_notification";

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
 * Send an email via AWS SES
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
    // Render React template to HTML if provided
    let htmlContent = html;
    if (react && !html) {
      htmlContent = await render(react);
    }

    if (!htmlContent) {
      return { success: false, error: "No email content provided" };
    }

    const recipients = Array.isArray(to) ? to : [to];

    const command = new SendEmailCommand({
      Source: EMAIL_CONFIG.from,
      Destination: {
        ToAddresses: recipients,
      },
      Message: {
        Subject: {
          Charset: "UTF-8",
          Data: subject,
        },
        Body: {
          Html: {
            Charset: "UTF-8",
            Data: htmlContent,
          },
        },
      },
      ReplyToAddresses: [EMAIL_CONFIG.replyTo],
    });

    const response = await sesClient.send(command);

    // Track the sent event
    await trackEmailEvent(recipients[0], "sent", emailType, {
      messageId: response.MessageId,
      ...metadata,
    });

    return { success: true, messageId: response.MessageId };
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

    const { data: existing } = await (supabase as any)
      .from("email_subscribers")
      .select("id, status")
      .eq("email", email.toLowerCase())
      .single();

    if (existing) {
      // Reactivate if previously unsubscribed
      if (existing.status === "unsubscribed") {
        await (supabase as any)
          .from("email_subscribers")
          .update({ status: "active", unsubscribed_at: null })
          .eq("id", existing.id);
        return { success: true, isNew: false };
      }
      return { success: true, isNew: false };
    }

    // Add new subscriber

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
    const { data: subscribers } = await (supabase as any)
      .from("email_subscribers")
      .select("status", { count: "exact" });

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

/**
 * Send an alert email to all admins
 * Used for critical issues like bundle fulfillment failures
 */
export async function sendAdminAlert({
  subject,
  message,
  details,
  alertType = "warning",
}: {
  subject: string;
  message: string;
  details?: Record<string, unknown>;
  alertType?: "warning" | "critical" | "info";
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Get admin emails from database
    const { data: adminEmails } = await (supabase as any)
      .from("admin_emails")
      .select("email");

    // Also get from environment variable
    const envAdmins =
      process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean) || [];

    // Combine and deduplicate
    const allAdmins = new Set<string>([
      ...envAdmins,
      ...(adminEmails || []).map((a: { email: string }) => a.email),
    ]);

    if (allAdmins.size === 0) {
      console.warn("No admin emails configured for alerts");
      return { success: false, error: "No admin emails configured" };
    }

    // Color based on alert type
    const colors = {
      critical: { bg: "#fee2e2", border: "#dc2626", text: "#991b1b" },
      warning: { bg: "#fef3c7", border: "#f59e0b", text: "#92400e" },
      info: { bg: "#dbeafe", border: "#3b82f6", text: "#1e40af" },
    };
    const color = colors[alertType];

    // Build HTML email
    const detailsHtml = details
      ? `<pre style="background: #f3f4f6; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 12px;">${JSON.stringify(details, null, 2)}</pre>`
      : "";

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: ${color.bg}; border-left: 4px solid ${color.border}; padding: 20px; border-radius: 8px;">
          <h2 style="margin: 0 0 12px; color: ${color.text};">${alertType.toUpperCase()}: ${subject}</h2>
          <p style="margin: 0; color: #374151;">${message}</p>
        </div>
        ${detailsHtml ? `<div style="margin-top: 20px;">${detailsHtml}</div>` : ""}
        <p style="color: #9ca3af; font-size: 12px; margin-top: 20px;">
          This is an automated alert from ${siteConfig.name} Admin System.
        </p>
      </div>
    `;

    // Send to all admins
    const command = new SendEmailCommand({
      Source: EMAIL_CONFIG.from,
      Destination: {
        ToAddresses: Array.from(allAdmins),
      },
      Message: {
        Subject: {
          Charset: "UTF-8",
          Data: `[${alertType.toUpperCase()}] ${subject}`,
        },
        Body: {
          Html: {
            Charset: "UTF-8",
            Data: html,
          },
        },
      },
    });

    await sesClient.send(command);
    console.log(`Admin alert sent to ${allAdmins.size} admins: ${subject}`);

    return { success: true };
  } catch (error) {
    console.error("Failed to send admin alert:", error);
    return { success: false, error: String(error) };
  }
}
