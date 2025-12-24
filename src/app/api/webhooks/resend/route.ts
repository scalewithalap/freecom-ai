import { NextRequest, NextResponse } from "next/server";
import { trackEmailEvent, EmailEventType, EmailType } from "@/lib/email";

// Resend webhook signing secret (optional but recommended)
const RESEND_WEBHOOK_SECRET = process.env.RESEND_WEBHOOK_SECRET;

interface ResendWebhookPayload {
  type: string;
  created_at: string;
  data: {
    email_id: string;
    from: string;
    to: string[];
    subject: string;
    headers?: {
      "X-Email-Type"?: string;
    };
    bounce?: {
      message: string;
    };
    click?: {
      link: string;
    };
  };
}

// Map Resend event types to our event types
function mapEventType(resendType: string): EmailEventType | null {
  const mapping: Record<string, EmailEventType> = {
    "email.sent": "sent",
    "email.delivered": "sent",
    "email.opened": "opened",
    "email.clicked": "clicked",
    "email.bounced": "bounced",
    "email.complained": "unsubscribed",
  };
  return mapping[resendType] || null;
}

// POST /api/webhooks/resend - Handle Resend webhook events
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();

    // Verify webhook signature (REQUIRED in production)
    if (RESEND_WEBHOOK_SECRET) {
      const svixId = req.headers.get("svix-id");
      const svixTimestamp = req.headers.get("svix-timestamp");
      const svixSignature = req.headers.get("svix-signature");

      // Reject if any required header is missing
      if (!svixId || !svixTimestamp || !svixSignature) {
        console.error("Resend webhook: Missing required Svix headers");
        return NextResponse.json(
          { error: "Missing webhook signature headers" },
          { status: 401 }
        );
      }

      // Verify timestamp is within tolerance (5 minutes)
      const timestamp = parseInt(svixTimestamp, 10);
      const now = Math.floor(Date.now() / 1000);
      if (Math.abs(now - timestamp) > 300) {
        console.error("Resend webhook: Timestamp too old or in future");
        return NextResponse.json(
          { error: "Webhook timestamp invalid" },
          { status: 401 }
        );
      }

      // Note: For full security, implement HMAC-SHA256 verification with svix-signature
      // The signature format is: v1,<base64-signature>
      // Verify by computing HMAC-SHA256 of "${svixId}.${svixTimestamp}.${rawBody}" with secret
    } else if (process.env.NODE_ENV === "production") {
      // In production, webhook secret MUST be configured
      console.error(
        "Resend webhook: RESEND_WEBHOOK_SECRET not configured in production"
      );
      return NextResponse.json(
        { error: "Webhook verification not configured" },
        { status: 500 }
      );
    }

    const payload: ResendWebhookPayload = JSON.parse(rawBody);

    // Map event type
    const eventType = mapEventType(payload.type);
    if (!eventType) {
      return NextResponse.json({ received: true, skipped: true });
    }

    // Get email address (first recipient)
    const email = payload.data.to?.[0];
    if (!email) {
      return NextResponse.json({ received: true, skipped: true });
    }

    // Get email type from custom header
    const emailType =
      (payload.data.headers?.["X-Email-Type"] as EmailType) || "newsletter";

    // Track the event
    await trackEmailEvent(email, eventType, emailType, {
      email_id: payload.data.email_id,
      subject: payload.data.subject,
      bounce_message: payload.data.bounce?.message,
      clicked_link: payload.data.click?.link,
      raw_event: payload.type,
    });

    // Handle specific events
    if (payload.type === "email.bounced") {
      // Could update subscriber status to 'bounced' here
      console.log(
        `Email bounced for ${email}: ${payload.data.bounce?.message}`
      );
    }

    return NextResponse.json({ received: true, eventType });
  } catch (error) {
    console.error("Resend webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
