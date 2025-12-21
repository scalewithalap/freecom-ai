/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import crypto from "crypto";
import { sendEmail } from "@/lib/email";
import { OrderConfirmationEmail } from "@/lib/email/templates/order-confirmation";

// Paddle webhook secret for signature verification
const PADDLE_WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET;

interface PaddleWebhookPayload {
  event_type: string;
  data: {
    id: string;
    transaction_id?: string;
    customer_id?: string;
    status?: string;
    details?: {
      totals?: {
        total?: string;
      };
    };
    customer?: {
      email?: string;
    };
    items?: Array<{
      price_id: string;
      product?: {
        id: string;
        name: string;
      };
      quantity: number;
      totals?: {
        total?: string;
      };
    }>;
    custom_data?: {
      clerk_id?: string;
      order_id?: string;
      items?: string;
      discount_code?: string;
      discount_amount?: string;
    };
  };
}

// Verify Paddle webhook signature
function verifyPaddleSignature(
  rawBody: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature || !secret) {
    console.warn("Missing signature or secret");
    return false;
  }

  try {
    // Parse the signature header
    // Format: ts=timestamp;h1=hash
    const parts = signature.split(";");
    const timestampPart = parts.find((p) => p.startsWith("ts="));
    const hashPart = parts.find((p) => p.startsWith("h1="));

    if (!timestampPart || !hashPart) {
      return false;
    }

    const timestamp = timestampPart.replace("ts=", "");
    const receivedHash = hashPart.replace("h1=", "");

    // Create the signed payload
    const signedPayload = `${timestamp}:${rawBody}`;

    // Calculate expected hash
    const expectedHash = crypto
      .createHmac("sha256", secret)
      .update(signedPayload)
      .digest("hex");

    return crypto.timingSafeEqual(
      Buffer.from(receivedHash),
      Buffer.from(expectedHash)
    );
  } catch (error) {
    console.error("Signature verification error:", error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("paddle-signature");

    // Verify webhook signature in production
    if (PADDLE_WEBHOOK_SECRET && process.env.NODE_ENV === "production") {
      const isValid = verifyPaddleSignature(
        rawBody,
        signature,
        PADDLE_WEBHOOK_SECRET
      );
      if (!isValid) {
        console.error("Invalid webhook signature");
        return NextResponse.json(
          { error: "Invalid signature" },
          { status: 401 }
        );
      }
    }

    const payload: PaddleWebhookPayload = JSON.parse(rawBody);
    console.log("Paddle webhook received:", payload.event_type);

    // Handle transaction completed event
    if (payload.event_type === "transaction.completed") {
      const { data } = payload;
      const transactionId = data.id || data.transaction_id;
      const customData = data.custom_data || {};
      const clerkId = customData.clerk_id;
      const orderId = customData.order_id;

      console.log("Processing transaction.completed:", {
        transactionId,
        orderId,
        clerkId,
      });
      console.log("Custom data:", JSON.stringify(customData));

      if (!orderId) {
        console.warn("Missing order_id in custom data");
        return NextResponse.json({ received: true });
      }

      const supabase = createServerSupabaseClient();

      // Get or create customer
      let customerId = null;
      const customerEmail = data.customer?.email;

      console.log("Customer lookup:", { clerkId, customerEmail });

      // Only look up customer if we have a valid (non-empty) clerk_id
      if (clerkId && clerkId.trim() !== "") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: customer, error: customerError } = await (supabase as any)
          .from("customers")
          .select("*")
          .eq("clerk_id", clerkId)
          .single();

        console.log("Customer lookup result:", {
          customer,
          error: customerError?.message,
        });

        if (customer) {
          customerId = customer.id;
          console.log("Found existing customer:", customerId);
        } else if (customerEmail) {
          // Create customer if doesn't exist
          console.log("Creating new customer with clerk_id:", clerkId);
          const { data: newCustomer, error: insertError } = await (
            supabase as any
          )
            .from("customers")
            .insert({
              clerk_id: clerkId,
              email: customerEmail,
            })
            .select()
            .single();

          if (newCustomer) {
            customerId = newCustomer.id;
            console.log("Created new customer:", customerId);
          } else {
            console.error("Failed to create customer:", insertError?.message);
          }
        }
      } else {
        console.log("No valid clerk_id, proceeding as guest checkout");
      }

      // Parse items from custom_data or from Paddle data
      let orderItems: {
        id: string;
        name: string;
        price: number;
        downloadUrl?: string;
      }[] = [];

      // Try to get items from custom_data first (passed from checkout)
      if (customData.items) {
        try {
          orderItems =
            typeof customData.items === "string"
              ? JSON.parse(customData.items)
              : customData.items;
        } catch {
          console.warn("Failed to parse items from custom_data");
        }
      }

      // Fallback to Paddle items if not in custom_data
      if (orderItems.length === 0 && data.items) {
        orderItems = data.items.map((item) => ({
          id: item.product?.id || item.price_id,
          name: item.product?.name || "Product",
          price: parseFloat(item.totals?.total || "0") / 100,
        }));
      }

      // Calculate total from Paddle or from items
      const total = data.details?.totals?.total
        ? parseFloat(data.details.totals.total) / 100
        : orderItems.reduce((sum, item) => sum + (item.price || 0), 0);

      // CREATE the order in Supabase
      console.log("Creating order in Supabase:", {
        orderId,
        customerId,
        total,
        itemsCount: orderItems.length,
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: createdOrder, error: orderError } = await (supabase as any)
        .from("orders")
        .insert({
          order_id: orderId,
          customer_id: customerId,
          paddle_transaction_id: transactionId,
          status: "completed",
          total: total,
          buyer_email: customerEmail || null,
          discount_code: customData.discount_code || null,
          discount_amount: customData.discount_amount
            ? parseFloat(customData.discount_amount)
            : null,
        })
        .select()
        .single();

      if (orderError) {
        console.error("Error creating order:", orderError);
        return NextResponse.json(
          { error: "Failed to create order" },
          { status: 500 }
        );
      }

      console.log("Order created successfully:", createdOrder.id);

      // Create order items
      if (createdOrder && orderItems.length > 0) {
        const orderItemsToInsert = orderItems.map((item) => ({
          order_id: createdOrder.id,
          product_id: item.id,
          product_name: item.name,
          price: item.price,
          download_url: item.downloadUrl || null,
        }));

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error: itemsError } = await (supabase as any)
          .from("order_items")
          .insert(orderItemsToInsert);

        if (itemsError) {
          console.error("Error creating order items:", itemsError);
        } else {
          console.log(`Created ${orderItemsToInsert.length} order items`);
        }

        // Create purchase records for each item (required for downloads API)
        if (customerId) {
          const purchasesToInsert = orderItems.map((item) => ({
            customer_id: customerId,
            product_id: item.id,
            order_id: createdOrder.id,
          }));

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error: purchasesError } = await (supabase as any)
            .from("purchases")
            .insert(purchasesToInsert);

          if (purchasesError) {
            console.error("Error creating purchases:", purchasesError);
          } else {
            console.log(`Created ${purchasesToInsert.length} purchase records`);
          }
        }

        // Track discount code usage if a coupon was used
        const discountCode = customData.discount_code;
        const discountAmount = customData.discount_amount
          ? parseFloat(customData.discount_amount)
          : 0;

        if (discountCode && discountAmount > 0) {
          console.log("Recording discount code usage:", {
            discountCode,
            discountAmount,
          });

          // Find the discount code by code
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data: discountCodeData } = await (supabase as any)
            .from("discount_codes")
            .select("id, times_used")
            .eq("code", discountCode.toUpperCase())
            .single();

          if (discountCodeData) {
            // Record usage in discount_code_usage table
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error: usageError } = await (supabase as any)
              .from("discount_code_usage")
              .insert({
                discount_code_id: discountCodeData.id,
                customer_id: customerId,
                order_id: createdOrder.id,
                discount_amount: discountAmount,
              });

            if (usageError) {
              console.error("Error recording discount usage:", usageError);
            } else {
              console.log("Discount usage recorded successfully");
            }

            // Also increment times_used in discount_codes table
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error: updateError } = await (supabase as any)
              .from("discount_codes")
              .update({ times_used: (discountCodeData.times_used || 0) + 1 })
              .eq("id", discountCodeData.id);

            if (updateError) {
              console.error("Error updating times_used:", updateError);
            } else {
              console.log("Discount times_used incremented");
            }
          } else {
            console.warn("Discount code not found in database:", discountCode);
          }
        }
      }

      // Send order confirmation email
      if (customerEmail) {
        try {
          await sendEmail({
            to: customerEmail,
            subject: `Order Confirmed! 🎉 #${orderId}`,
            react: OrderConfirmationEmail({
              orderId,
              customerName: "Customer",
              items: orderItems.map((item) => ({
                name: item.name,
                price: item.price,
                downloadUrl: `https://zeroheadache.com/account`,
              })),
              total,
            }),
            emailType: "order_confirmation",
            metadata: { orderId, transactionId },
          });
          console.log("Order confirmation email sent to:", customerEmail);
        } catch (emailError) {
          console.error("Failed to send order confirmation email:", emailError);
        }

        // Create post-purchase email sequence
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any).from("email_sequences").insert({
            email: customerEmail,
            sequence_name: "post_purchase",
            step: 0,
            metadata: {
              product_name: orderItems[0]?.name,
              order_id: orderId,
            },
          });
        } catch {
          console.warn("Failed to create post-purchase sequence");
        }

        // Mark any abandoned cart as recovered
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any)
            .from("abandoned_carts")
            .update({ recovered: true })
            .eq("email", customerEmail)
            .eq("recovered", false);
        } catch {
          console.warn("Failed to update abandoned cart");
        }
      }

      console.log(`Order ${orderId} created and completed successfully`);
    }

    // Handle transaction refunded event
    if (payload.event_type === "transaction.refunded") {
      const { data } = payload;
      const transactionId = data.id || data.transaction_id;

      if (transactionId) {
        const supabase = createServerSupabaseClient();

        // Fetch the order first to get details for email
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: order } = await (supabase as any)
          .from("orders")
          .select(
            `
            *,
            order_items (*)
          `
          )
          .eq("paddle_transaction_id", transactionId)
          .single();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error: updateError } = await (supabase as any)
          .from("orders")
          .update({ status: "refunded" })
          .eq("paddle_transaction_id", transactionId);

        if (updateError) {
          console.error("Error updating refunded order:", updateError);
        }

        // Send refund notification email
        if (order) {
          const customerEmail = order.buyer_email;
          if (customerEmail) {
            try {
              const { OrderStatusEmail } =
                await import("@/lib/email/templates/order-status");
              const orderItems = (order.order_items || []).map(
                (item: { product_name: string; price: string }) => ({
                  name: item.product_name,
                  price: parseFloat(item.price),
                })
              );

              await sendEmail({
                to: customerEmail,
                subject: `Refund Processed - Order #${order.order_id}`,
                react: OrderStatusEmail({
                  orderId: order.order_id,
                  customerName: "Customer",
                  status: "refunded",
                  items: orderItems,
                  total: parseFloat(order.total),
                  refundAmount: parseFloat(order.total),
                }),
                emailType: "order_status",
                metadata: { orderId: order.order_id, transactionId },
              });
              console.log("Refund notification email sent to:", customerEmail);
            } catch (emailError) {
              console.error("Failed to send refund email:", emailError);
            }
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
