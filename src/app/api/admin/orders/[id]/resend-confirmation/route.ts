import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";
import { OrderConfirmationEmail } from "@/lib/email/templates/order-confirmation";
import { logAdminAction } from "@/lib/admin/audit-log";

// POST /api/admin/orders/[id]/resend-confirmation - Resend order confirmation email
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    // Fetch order with items
    const { data: order, error } = await (supabase as any)
      .from("orders")
      .select(
        `
        *,
        order_items (*)
      `
      )
      .eq("id", id)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Get customer email
    let customerEmail = order.buyer_email;

    // If no buyer_email, try to get from customer table
    if (!customerEmail && order.customer_id) {
      const { data: customer } = await (supabase as any)
        .from("customers")
        .select("email")
        .eq("id", order.customer_id)
        .single();

      if (customer) {
        customerEmail = customer.email;
      }
    }

    if (!customerEmail) {
      return NextResponse.json(
        { error: "No email address found for this order" },
        { status: 400 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;

    // Prepare order items for email
    const orderItems = (order.order_items || []).map(
      (item: { product_name: string; price: string }) => ({
        name: item.product_name,
        price: parseFloat(item.price),
        downloadUrl: `${baseUrl}/account`,
      })
    );

    // Send confirmation email
    const result = await sendEmail({
      to: customerEmail,
      subject: `Order Confirmed! 🎉 #${order.order_id}`,
      react: OrderConfirmationEmail({
        orderId: order.order_id,
        customerName: "Customer",
        items: orderItems,
        total: parseFloat(order.total),
      }),
      emailType: "order_confirmation",
      metadata: { orderId: order.order_id, resent: true },
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to send email" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "resend_order_confirmation",
      targetType: "order",
      targetId: id,
      newValue: { email: customerEmail, orderId: order.order_id },
    });

    return NextResponse.json({
      success: true,
      message: `Confirmation email sent to ${customerEmail}`,
      messageId: result.messageId,
    });
  } catch (error) {
    console.error("Error resending confirmation:", error);
    return NextResponse.json(
      { error: "Failed to resend confirmation email" },
      { status: 500 }
    );
  }
}
