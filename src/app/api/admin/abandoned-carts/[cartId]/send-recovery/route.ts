import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { logAdminAction } from "@/lib/admin/audit-log";
import { siteConfig } from "@/lib/site-config";

// POST /api/admin/abandoned-carts/[cartId]/send-recovery - Send recovery email
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ cartId: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { cartId } = await params;
    const supabase = createServerSupabaseClient();

    // Get the abandoned cart
    const { data: cart, error: cartError } = await (supabase as any)
      .from("abandoned_carts")
      .select("*")
      .eq("id", cartId)
      .single();

    if (cartError || !cart) {
      return NextResponse.json({ error: "Cart not found" }, { status: 404 });
    }

    if (!cart.email) {
      return NextResponse.json(
        { error: "No email address for this cart" },
        { status: 400 }
      );
    }

    if (cart.recovered) {
      return NextResponse.json(
        { error: "This cart has already been recovered" },
        { status: 400 }
      );
    }

    // Build cart items list for email
    const cartItems = cart.cart_items || [];
    const itemsList = cartItems
      .map(
        (item: { name: string; price: number }) =>
          `• ${item.name} - $${item.price.toFixed(2)}`
      )
      .join("\n");

    // Send recovery email
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; padding: 30px 0;">
          <h1 style="color: #CB0000; margin: 0;">You left something behind! 🛒</h1>
        </div>
        <div style="background: linear-gradient(135deg, #f5f3ff 0%, #fdf2f8 100%); padding: 30px; border-radius: 16px; margin-bottom: 20px;">
          <p style="font-size: 18px; color: #333; margin: 0 0 20px;">Hi there,</p>
          <p style="color: #666;">We noticed you left some items in your cart. Don't worry - we saved them for you!</p>
          <div style="background: white; padding: 20px; border-radius: 12px; margin: 20px 0;">
            <h3 style="margin: 0 0 15px; color: #070707;">Your Cart:</h3>
            <pre style="margin: 0; font-family: inherit; white-space: pre-wrap;">${itemsList}</pre>
            <hr style="border: none; border-top: 1px solid #eee; margin: 15px 0;">
            <p style="margin: 0; font-weight: bold; color: #070707;">Total: $${(cart.total || 0).toFixed(2)}</p>
          </div>
        </div>
        <div style="text-align: center; padding: 20px;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/cart" style="display: inline-block; background: #CB0000; color: white; padding: 16px 40px; border-radius: 8px; text-decoration: none; font-weight: bold;">Complete Your Order</a>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 30px;">
          This is a reminder email from ${siteConfig.name}.
        </p>
      </div>
    `;

    const result = await sendEmail({
      to: cart.email,
      subject: "You left items in your cart! 🛒",
      html: emailHtml,
      emailType: "abandoned_cart",
      metadata: { cartId },
    });

    if (!result.success) {
      return NextResponse.json(
        { error: "Failed to send email", details: result.error },
        { status: 500 }
      );
    }

    // Update email sent count
    await (supabase as any)
      .from("abandoned_carts")
      .update({
        recovery_emails_sent: (cart.recovery_emails_sent || 0) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", cartId);

    // Log admin action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "other",
      targetType: "other",
      targetId: cartId,
      metadata: {
        action_type: "send_recovery_email",
        recipient: cart.email,
        cart_total: cart.total,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Recovery email error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
