import { NextRequest, NextResponse } from "next/server";
import { trackEmailEvent, EmailEventType, EmailType } from "@/lib/email";
import crypto from "crypto";

// Resend webhook signing secret (REQUIRED in production)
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

/**
 * Verify Resend/Svix webhook signature using HMAC-SHA256
 *
 * Svix signature format: v1,<base64-signature> (may have multiple signatures separated by spaces)
 * Signed payload: "${svixId}.${svixTimestamp}.${rawBody}"
 */
function verifyWebhookSignature(
  secret: string,
  svixId: string,
  svixTimestamp: string,
  rawBody: string,
  svixSignature: string
): boolean {
  // The secret may be prefixed with "whsec_" - extract the base64 part
  const secretKey = secret.startsWith("whsec_") ? secret.slice(6) : secret;

  // Decode the base64 secret
  let decodedSecret: Buffer;
  try {
    decodedSecret = Buffer.from(secretKey, "base64");
  } catch {
    console.error("Resend webhook: Failed to decode webhook secret");
    return false;
  }

  // Build the signed payload
  const signedPayload = `${svixId}.${svixTimestamp}.${rawBody}`;

  // Calculate expected signature
  const expectedSignature = crypto
    .createHmac("sha256", decodedSecret)
    .update(signedPayload)
    .digest("base64");

  // Svix signature format: "v1,<sig1> v1,<sig2> ..."
  // We need to check if any of the provided signatures match
  const signatures = svixSignature.split(" ");

  for (const sig of signatures) {
    const [version, signatureValue] = sig.split(",");

    if (version !== "v1") {
      continue; // Only support v1 signatures
    }

    if (!signatureValue) {
      continue;
    }

    // Use timing-safe comparison to prevent timing attacks
    try {
      const expectedBuffer = Buffer.from(expectedSignature);
      const receivedBuffer = Buffer.from(signatureValue);

      if (expectedBuffer.length !== receivedBuffer.length) {
        continue;
      }

      if (crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
        return true;
      }
    } catch {
      continue;
    }
  }

  return false;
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

      // Verify HMAC-SHA256 signature
      const isValid = verifyWebhookSignature(
        RESEND_WEBHOOK_SECRET,
        svixId,
        svixTimestamp,
        rawBody,
        svixSignature
      );

      if (!isValid) {
        console.error("Resend webhook: Invalid signature");
        return NextResponse.json(
          { error: "Invalid webhook signature" },
          { status: 401 }
        );
      }
    } else if (process.env.NODE_ENV === "production") {
      // In production, webhook secret MUST be configured
      console.error(
        "Resend webhook: RESEND_WEBHOOK_SECRET not configured in production"
      );
      return NextResponse.json(
        { error: "Webhook verification not configured" },
        { status: 500 }
      );
    } else {
      // Development mode warning
      console.warn(
        "⚠️ Resend webhook: Signature verification disabled in development. " +
          "Set RESEND_WEBHOOK_SECRET to test verification."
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
