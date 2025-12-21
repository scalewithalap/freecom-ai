import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { AbandonedCartEmail } from "@/lib/email/templates/abandoned-cart";

// Cron secret for authentication
const CRON_SECRET = process.env.CRON_SECRET;

// Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Time intervals for abandoned cart emails (in milliseconds)
const EMAIL_INTERVALS = [
  { hours: 1, emailNumber: 1 },   // 1 hour after abandonment
  { hours: 24, emailNumber: 2 },  // 24 hours after abandonment
  { hours: 72, emailNumber: 3 },  // 72 hours after abandonment
];

interface CartItem {
  name: string;
  price: number;
  image?: string;
}

interface AbandonedCart {
  id: string;
  email: string;
  cart_items: CartItem[];
  total: number;
  recovery_emails_sent: number;
  created_at: string;
}

// POST /api/cron/abandoned-cart - Process abandoned carts and send recovery emails
export async function POST(req: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = req.headers.get("authorization");
    if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get abandoned carts that haven't been recovered
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: carts, error } = await (supabase as any)
      .from("abandoned_carts")
      .select("*")
      .eq("recovered", false)
      .lt("recovery_emails_sent", 3);

    if (error) {
      console.error("Error fetching abandoned carts:", error);
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    const now = Date.now();
    let emailsSent = 0;

    for (const cart of carts as AbandonedCart[]) {
      if (!cart.email) continue;

      const cartAge = now - new Date(cart.created_at).getTime();
      const hoursOld = cartAge / (1000 * 60 * 60);

      // Find the appropriate email to send
      const emailToSend = EMAIL_INTERVALS.find(
        (interval) =>
          hoursOld >= interval.hours &&
          cart.recovery_emails_sent < interval.emailNumber
      );

      if (emailToSend) {
        // Send abandoned cart email
        const result = await sendEmail({
          to: cart.email,
          subject: getEmailSubject(emailToSend.emailNumber),
          react: AbandonedCartEmail({
            items: cart.cart_items,
            total: cart.total,
            cartUrl: `https://zeroheadache.com/cart?recover=${cart.id}`,
          }),
          emailType: "abandoned_cart",
          metadata: {
            cartId: cart.id,
            emailNumber: emailToSend.emailNumber,
          },
        });

        if (result.success) {
          // Update cart with emails sent count
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any)
            .from("abandoned_carts")
            .update({ recovery_emails_sent: emailToSend.emailNumber })
            .eq("id", cart.id);

          emailsSent++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      processed: carts?.length || 0,
      emailsSent,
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

function getEmailSubject(emailNumber: number): string {
  switch (emailNumber) {
    case 1:
      return "You left something behind! 🛒";
    case 2:
      return "Your cart is waiting for you...";
    case 3:
      return "Last chance! Complete your purchase";
    default:
      return "Don't forget your cart!";
  }
}
