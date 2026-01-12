import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { CartRecoveryEmail } from "@/lib/email/templates/cart-recovery";
import { render } from "@react-email/render";
import { v4 as uuidv4 } from "uuid";
import { siteConfig } from "@/lib/site-config";

// POST /api/cart/save - Save cart for later with email recovery
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, items } = body;

    if (!email || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Email and items are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Generate unique recovery token
    const recoveryToken = uuidv4();

    // Check if there's an existing abandoned cart for this email
    const { data: existingCart } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("abandoned_carts")
      .select("id")
      .eq("email", email)
      .eq("recovered", false)
      .single();

    if (existingCart) {
      // Update existing cart
      await (supabase as ReturnType<typeof createServerSupabaseClient>)
        .from("abandoned_carts")
        .update({
          cart_items: items,
          recovery_token: recoveryToken,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingCart.id);
    } else {
      // Create new abandoned cart entry
      await (supabase as ReturnType<typeof createServerSupabaseClient>)
        .from("abandoned_carts")
        .insert({
          email,
          cart_items: items,
          recovery_token: recoveryToken,
          recovered: false,
          emails_sent: 0,
        });
    }

    // Calculate cart total for email
    const cartTotal = items.reduce(
      (sum: number, item: { price: number; quantity: number }) =>
        sum + item.price * (item.quantity || 1),
      0
    );

    // Generate recovery URL
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    const recoveryUrl = `${baseUrl}/cart/restore/${recoveryToken}`;

    // Send cart saved email
    try {
      const emailHtml = await render(
        CartRecoveryEmail({
          customerEmail: email,
          cartItems: items,
          cartTotal,
          recoveryUrl,
          emailType: "saved",
        })
      );

      await sendEmail({
        to: email,
        subject: `Your Cart Has Been Saved - ${siteConfig.name}`,
        html: emailHtml,
        emailType: "abandoned_cart",
      });
    } catch (emailError) {
      console.error("Failed to send cart saved email:", emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      recoveryUrl,
    });
  } catch (error) {
    console.error("Error saving cart:", error);
    return NextResponse.json({ error: "Failed to save cart" }, { status: 500 });
  }
}
