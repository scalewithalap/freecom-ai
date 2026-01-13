import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import crypto from "crypto";
import { sendEmail, sendAdminAlert } from "@/lib/email";
import { OrderConfirmationEmail } from "@/lib/email/templates/order-confirmation";

// Import credit system functions
import {
  grantSubscriptionCredits,
  cancelSubscriptionCredits,
  addTopupCredits,
} from "@/lib/credits";
import { getSystemSettings } from "@/lib/dynamic-config";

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
      subscriber_discount?: string;
      affiliate_code?: string;
      // Gift purchase fields
      is_gift?: string;
      gift_recipient_email?: string;
      gift_recipient_name?: string;
      gift_message?: string;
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

    // Verify webhook signature whenever secret is configured
    // This ensures security testing works in development/staging too
    if (PADDLE_WEBHOOK_SECRET) {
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
    } else if (process.env.NODE_ENV === "production") {
      // In production, webhook secret MUST be configured
      console.error(
        "CRITICAL: PADDLE_WEBHOOK_SECRET not configured in production"
      );
      return NextResponse.json(
        { error: "Webhook verification not configured" },
        { status: 500 }
      );
    } else {
      // Development mode without secret - warn but allow
      console.warn(
        "⚠️ Paddle webhook: Signature verification disabled. " +
          "Set PADDLE_WEBHOOK_SECRET to test verification."
      );
    }

    const payload: PaddleWebhookPayload = JSON.parse(rawBody);
    console.log("Paddle webhook received:", payload.event_type);

    // ========================================================================
    // IDEMPOTENCY CHECK - Prevent duplicate processing
    // ========================================================================
    const eventId = `${payload.event_type}_${payload.data?.id || payload.data?.transaction_id || Date.now()}`;
    const supabaseForIdempotency = createServerSupabaseClient();

    // Check if this event was already processed
    const { data: existingEvent } = await (supabaseForIdempotency as any)
      .from("webhook_events")
      .select("id, status")
      .eq("event_id", eventId)
      .single();

    if (existingEvent) {
      console.log(`Webhook event ${eventId} already processed, skipping`);
      return NextResponse.json({
        received: true,
        skipped: true,
        reason: "Event already processed",
      });
    }

    // Log the webhook event for idempotency tracking
    try {
      await (supabaseForIdempotency as any).from("webhook_events").insert({
        event_id: eventId,
        event_type: payload.event_type,
        source: "paddle",
        payload: payload,
        status: "processed",
      });
    } catch {
      // Race condition - another instance already inserted this event
      console.log(
        `Webhook event ${eventId} inserted by another instance, skipping`
      );
      return NextResponse.json({
        received: true,
        skipped: true,
        reason: "Event processed by another instance",
      });
    }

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

      // ============================================
      // CREDIT PACK PURCHASE HANDLING
      // ============================================
      const extendedCustomData = customData as Record<string, unknown>;
      if (extendedCustomData.credit_pack_slug) {
        console.log(
          "Processing credit pack purchase:",
          extendedCustomData.credit_pack_slug
        );

        const supabase = createServerSupabaseClient();

        // Get customer
        let customerId = extendedCustomData.customer_id as string | undefined;
        if (!customerId && clerkId) {
          const { data: customer } = await (supabase as any)
            .from("customers")
            .select("id")
            .eq("clerk_id", clerkId)
            .single();
          customerId = customer?.id;
        }

        if (!customerId) {
          console.warn("No customer found for credit pack purchase");
          return NextResponse.json({ received: true });
        }

        // Get credit pack
        const { data: pack } = await (supabase as any)
          .from("credit_packs")
          .select("id, credits, price")
          .eq("slug", extendedCustomData.credit_pack_slug)
          .single();

        if (!pack) {
          console.warn(
            "Credit pack not found:",
            extendedCustomData.credit_pack_slug
          );
          return NextResponse.json({ received: true });
        }

        // Add top-up credits
        try {
          await addTopupCredits(
            customerId,
            pack.credits,
            transactionId || "unknown"
          );
          console.log(
            `Added ${pack.credits} top-up credits to customer ${customerId}`
          );

          // Record the purchase
          await (supabase as any).from("credit_topup_purchases").insert({
            customer_id: customerId,
            credit_pack_id: pack.id,
            paddle_transaction_id: transactionId,
            credits_purchased: pack.credits,
            amount_paid: pack.price,
            status: "completed",
          });

          console.log("Credit pack purchase recorded successfully");
        } catch (creditError) {
          console.error("Error adding top-up credits:", creditError);
        }

        return NextResponse.json({ received: true });
      }

      // Regular order processing continues below...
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
      } else if (customerEmail) {
        // Guest checkout - create or find customer by email
        console.log(
          "Guest checkout, looking up customer by email:",
          customerEmail
        );

        // First try to find existing customer by email
        const { data: existingCustomer } = await (supabase as any)
          .from("customers")
          .select("id")
          .eq("email", customerEmail)
          .single();

        if (existingCustomer) {
          customerId = existingCustomer.id;
          console.log("Found existing customer by email:", customerId);
        } else {
          // Create guest customer with prefixed clerk_id for later account linking
          const guestClerkId = `guest_${customerEmail.replace(/[^a-zA-Z0-9]/g, "_")}_${Date.now()}`;
          const { data: newCustomer, error: insertError } = await (
            supabase as any
          )
            .from("customers")
            .insert({
              clerk_id: guestClerkId,
              email: customerEmail,
            })
            .select()
            .single();

          if (newCustomer) {
            customerId = newCustomer.id;
            console.log("Created guest customer:", customerId);
          } else {
            console.error(
              "Failed to create guest customer:",
              insertError?.message
            );
          }
        }
      } else {
        console.log(
          "No clerk_id and no email, proceeding without customer record"
        );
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

        const { error: itemsError } = await (supabase as any)
          .from("order_items")
          .insert(orderItemsToInsert);

        if (itemsError) {
          console.error("Error creating order items:", itemsError);
        } else {
          console.log(`Created ${orderItemsToInsert.length} order items`);
        }

        // Create purchase records for each item (required for downloads API)
        // SKIP for gift purchases - recipient will get purchase upon redemption
        const isGiftPurchase = customData.is_gift === "true";

        if (customerId && !isGiftPurchase) {
          const purchasesToInsert = orderItems.map((item) => ({
            customer_id: customerId,
            product_id: item.id,
            order_id: createdOrder.id,
          }));

          const { error: purchasesError } = await (supabase as any)
            .from("purchases")
            .insert(purchasesToInsert);

          if (purchasesError) {
            console.error("Error creating purchases:", purchasesError);
          } else {
            console.log(`Created ${purchasesToInsert.length} purchase records`);
          }

          // ============================================
          // BUNDLE PURCHASE VERIFICATION
          // ============================================
          // Verify all items were properly provisioned
          const { data: createdPurchases } = await (supabase as any)
            .from("purchases")
            .select("product_id")
            .eq("order_id", createdOrder.id)
            .eq("customer_id", customerId);

          const createdProductIds = new Set(
            (createdPurchases || []).map(
              (p: { product_id: string }) => p.product_id
            )
          );
          const missingProducts = orderItems.filter(
            (item) => !createdProductIds.has(item.id)
          );

          if (missingProducts.length > 0) {
            console.error("CRITICAL: Bundle purchase verification failed!", {
              orderId,
              customerId,
              missingProducts: missingProducts.map((p) => p.id),
              expectedCount: orderItems.length,
              actualCount: createdPurchases?.length || 0,
            });
            // Send admin alert for incomplete fulfillment
            await sendAdminAlert({
              subject: "Bundle Fulfillment Failure",
              message: `Order ${orderId} has incomplete product provisioning. ${missingProducts.length} of ${orderItems.length} products were not created.`,
              details: {
                orderId,
                customerId,
                customerEmail: customerEmail || "unknown",
                missingProducts: missingProducts.map((p) => ({
                  id: p.id,
                  name: p.name,
                })),
                expectedCount: orderItems.length,
                actualCount: createdPurchases?.length || 0,
                timestamp: new Date().toISOString(),
              },
              alertType: "critical",
            });
          } else if (orderItems.length > 1) {
            console.log(
              `Bundle verification passed: ${orderItems.length} products provisioned`
            );
          }
        }

        // ============================================
        // GIFT PURCHASE HANDLING
        // ============================================
        if (isGiftPurchase && customerId) {
          console.log("Processing gift purchase...");
          const giftRecipientEmail = customData.gift_recipient_email;
          const giftRecipientName = customData.gift_recipient_name || null;
          const giftMessage = customData.gift_message || null;

          if (giftRecipientEmail) {
            // Create gift records for each order item
            for (const item of orderItems) {
              // Generate unique gift code
              const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
              let giftCode = "GIFT-";
              for (let i = 0; i < 8; i++) {
                giftCode += chars.charAt(
                  Math.floor(Math.random() * chars.length)
                );
              }

              const expiresAt = new Date();
              expiresAt.setFullYear(expiresAt.getFullYear() + 1); // 1 year validity

              const giftData = {
                order_id: createdOrder.id,
                order_item_id: createdOrder.id, // Will be updated with actual item ID if available
                product_id: item.id,
                gifter_customer_id: customerId,
                gifter_name: customerEmail?.split("@")[0] || "Someone",
                gifter_email: customerEmail || "",
                recipient_email: giftRecipientEmail,
                recipient_name: giftRecipientName,
                gift_message: giftMessage,
                gift_code: giftCode,
                status: "pending",
                send_immediately: true,
                expires_at: expiresAt.toISOString(),
              };

              const { data: createdGift, error: giftError } = await (
                supabase as any
              )
                .from("gift_purchases")
                .insert(giftData)
                .select()
                .single();

              if (giftError) {
                console.error("Error creating gift record:", giftError);
              } else {
                console.log(
                  "Created gift record:",
                  createdGift.id,
                  "Code:",
                  giftCode
                );

                // Send gift notification email to recipient
                try {
                  const giftEmailHtml = `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                      <div style="text-align: center; padding: 30px 0;">
                        <h1 style="color: purple-600; margin: 0;">🎁 You've Received a Gift!</h1>
                      </div>
                      <div style="background: linear-gradient(135deg, #f5f3ff 0%, #fdf2f8 100%); padding: 30px; border-radius: 16px; margin-bottom: 20px;">
                        <p style="font-size: 18px; color: #333; margin: 0 0 10px;">Hey${giftRecipientName ? ` ${giftRecipientName}` : ""},</p>
                        <p style="color: #666;"><strong>${customerEmail?.split("@")[0] || "Someone special"}</strong> sent you a gift!</p>
                        ${
                          giftMessage
                            ? `<div style="background: white; padding: 20px; border-radius: 12px; margin: 20px 0; border-left: 4px solid purple-600;">
                          <p style="margin: 0; font-style: italic; color: #555;">&quot;${giftMessage}&quot;</p>
                        </div>`
                            : ""
                        }
                        <div style="background: white; padding: 20px; border-radius: 12px; text-align: center;">
                          <p style="margin: 0 0 10px; color: #666;">Your Gift:</p>
                          <p style="font-size: 20px; font-weight: bold; color: #070707; margin: 0;">${item.name}</p>
                        </div>
                      </div>
                      <div style="text-align: center; padding: 20px; background: #f9fafb; border-radius: 12px;">
                        <p style="margin: 0 0 15px; color: #666;">Use this code to redeem your gift:</p>
                        <div style="font-family: monospace; font-size: 28px; font-weight: bold; color: purple-600; background: white; padding: 15px 30px; border-radius: 8px; display: inline-block; letter-spacing: 2px;">
                          ${giftCode}
                        </div>
                        <div style="margin-top: 20px;">
                          <a href="${process.env.NEXT_PUBLIC_APP_URL}/gift?code=${giftCode}" style="display: inline-block; background: #CB0000; color: white; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Redeem Now</a>
                        </div>
                      </div>
                      <p style="text-align: center; color: #999; font-size: 12px; margin-top: 30px;">This gift expires in 1 year.</p>
                    </div>
                  `;

                  await sendEmail({
                    to: giftRecipientEmail,
                    subject: `🎁 ${customerEmail?.split("@")[0] || "Someone"} sent you a gift!`,
                    html: giftEmailHtml,
                    emailType: "gift_notification",
                  });

                  // Update gift status to sent
                  await (supabase as any)
                    .from("gift_purchases")
                    .update({
                      status: "sent",
                      sent_at: new Date().toISOString(),
                    })
                    .eq("id", createdGift.id);

                  console.log("Gift email sent to:", giftRecipientEmail);
                } catch (emailError) {
                  console.error("Error sending gift email:", emailError);
                }
              }
            }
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

          const { data: discountCodeData } = await (supabase as any)
            .from("discount_codes")
            .select("id, times_used")
            .eq("code", discountCode.toUpperCase())
            .single();

          if (discountCodeData) {
            // Record usage in discount_code_usage table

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

            const { error: updateError } = await (supabase as any)
              .from("discount_codes")
              .update({ times_used: (discountCodeData.times_used || 0) + 1 })
              .eq("id", discountCodeData.id);

            if (updateError) {
              console.error("Error updating times_used:", updateError);
            } else {
              console.log("Discount times_used incremented");
            }
          } else if (discountCode.toUpperCase().startsWith("USR-")) {
            // Handle review reward codes
            console.log("Marking review reward code as used:", discountCode);

            const { error: reviewRewardError } = await (supabase as any)
              .from("review_rewards")
              .update({
                is_used: true,
                used_at: new Date().toISOString(),
                used_order_id: createdOrder.id,
              })
              .eq("discount_code", discountCode.toUpperCase());

            if (reviewRewardError) {
              console.error(
                "Error marking review reward as used:",
                reviewRewardError
              );
            } else {
              console.log("Review reward marked as used successfully");
            }
          } else {
            console.warn("Discount code not found in database:", discountCode);
          }
        }

        // ============================================
        // AFFILIATE COMMISSION TRACKING
        // ============================================
        const affiliateCode = customData.affiliate_code;
        let affiliateId: string | null = null;
        let attributionSource: "referral_link" | "coupon_code" =
          "referral_link";

        // Check for affiliate attribution via referral link code
        if (affiliateCode && affiliateCode.trim() !== "") {
          console.log("Checking affiliate referral code:", affiliateCode);

          const { data: affiliate } = await (supabase as any)
            .from("affiliates")
            .select("id, commission_rate, status")
            .eq("referral_code", affiliateCode.toUpperCase())
            .single();

          if (affiliate && affiliate.status === "approved") {
            affiliateId = affiliate.id;
            attributionSource = "referral_link";
          }
        }

        // If no referral link, check if discount code is linked to an affiliate
        if (!affiliateId && discountCode) {
          console.log("Checking affiliate coupon attribution:", discountCode);

          // First, get the discount code ID from discount_codes table
          const { data: discountCodeRecord } = await (supabase as any)
            .from("discount_codes")
            .select("id")
            .eq("code", discountCode.toUpperCase())
            .single();

          if (discountCodeRecord) {
            // Now find if this discount code is linked to an affiliate
            const { data: affiliateCoupon } = await (supabase as any)
              .from("affiliate_coupons")
              .select(
                "affiliate_id, custom_commission_rate, affiliates!inner(id, commission_rate, status)"
              )
              .eq("discount_code_id", discountCodeRecord.id)
              .single();

            if (
              affiliateCoupon &&
              affiliateCoupon.affiliates?.status === "approved"
            ) {
              affiliateId = affiliateCoupon.affiliate_id;
              attributionSource = "coupon_code";
            }
          }
        }

        // Create commission if affiliate found
        if (affiliateId) {
          console.log(
            "Checking affiliate commission eligibility for:",
            affiliateId
          );

          // ============================================
          // FIRST-TIME CONVERSION CHECK
          // Affiliates only get commission for initial customer conversion
          // ============================================

          // Check if customer has any prior orders (repeat customer check)
          let isFirstTimeCustomer = true;
          if (customerId) {
            const { count: priorOrderCount } = await (supabase as any)
              .from("orders")
              .select("id", { count: "exact", head: true })
              .eq("customer_id", customerId)
              .neq("id", createdOrder.id);

            if (priorOrderCount && priorOrderCount > 0) {
              isFirstTimeCustomer = false;
              console.log(
                "Skipping commission - customer has prior orders:",
                priorOrderCount
              );
            }
          }

          // Check if this affiliate already earned a commission for this customer
          let affiliateAlreadyConverted = false;
          if (customerId && isFirstTimeCustomer) {
            const { data: existingConversion } = await (supabase as any)
              .from("affiliate_commissions")
              .select("id")
              .eq("affiliate_id", affiliateId)
              .limit(1);

            // Also check if any affiliate has converted this customer before
            const { data: anyAffiliateConversion } = await (supabase as any)
              .from("affiliate_commissions")
              .select("id, orders!inner(customer_id)")
              .eq("orders.customer_id", customerId)
              .limit(1);

            if (
              (existingConversion && existingConversion.length > 0) ||
              (anyAffiliateConversion && anyAffiliateConversion.length > 0)
            ) {
              affiliateAlreadyConverted = true;
              console.log(
                "Skipping commission - customer already converted by an affiliate"
              );
            }
          }

          // Only create commission for first-time conversions
          if (isFirstTimeCustomer && !affiliateAlreadyConverted) {
            // Get affiliate's commission rate
            const { data: affiliate } = await (supabase as any)
              .from("affiliates")
              .select("commission_rate, total_earnings, total_conversions")
              .eq("id", affiliateId)
              .single();

            if (affiliate) {
              const commissionRate = parseFloat(
                affiliate.commission_rate || 10
              );
              const commissionAmount = total * (commissionRate / 100);

              // Create commission record
              const { error: commissionError } = await (supabase as any)
                .from("affiliate_commissions")
                .insert({
                  affiliate_id: affiliateId,
                  order_id: createdOrder.id,
                  order_total: total,
                  commission_rate: commissionRate,
                  commission_amount: commissionAmount,
                  attribution_source: attributionSource,
                  coupon_code: discountCode || null,
                  status: "pending",
                });

              if (commissionError) {
                console.error("Error creating commission:", commissionError);
              } else {
                console.log("Commission created:", {
                  affiliateId,
                  amount: commissionAmount,
                });

                // Update affiliate stats
                await (supabase as any)
                  .from("affiliates")
                  .update({
                    total_earnings:
                      parseFloat(affiliate.total_earnings || 0) +
                      commissionAmount,
                    total_conversions: (affiliate.total_conversions || 0) + 1,
                  })
                  .eq("id", affiliateId);

                // Mark referral as converted if from referral link
                if (attributionSource === "referral_link" && affiliateCode) {
                  await (supabase as any)
                    .from("affiliate_referrals")
                    .update({
                      converted: true,
                      order_id: createdOrder.id,
                      conversion_value: total,
                    })
                    .eq("referral_code", affiliateCode.toUpperCase())
                    .eq("converted", false)
                    .order("created_at", { ascending: false })
                    .limit(1);
                }
              }
            }
          }
        }
      }

      // Send order confirmation email with direct download links
      if (customerEmail) {
        // Import site config for URLs and email download utility
        const { siteConfig } = await import("@/lib/site-config");
        const { generateEmailDownloadUrl } =
          await import("@/lib/email/email-downloads");

        try {
          // Generate signed download URLs for each product (24-hour expiry)
          const itemsWithDownloadUrls = await Promise.all(
            orderItems.map(async (item) => {
              const downloadInfo = await generateEmailDownloadUrl(item.id);
              return {
                name: item.name,
                price: item.price,
                downloadUrl: downloadInfo?.url || siteConfig.pages.account,
              };
            })
          );

          const settings = await getSystemSettings();

          await sendEmail({
            to: customerEmail,
            subject: `Order Confirmed! 🎉 #${orderId}`,
            react: OrderConfirmationEmail({
              orderId,
              customerName: "Customer",
              items: itemsWithDownloadUrls,
              total,
              primaryColor: settings.branding.primaryColor,
            }),
            emailType: "order_confirmation",
            metadata: { orderId, transactionId },
          });
          console.log(
            "Order confirmation email sent to:",
            customerEmail,
            "with direct download links"
          );
        } catch (emailError) {
          console.error("Failed to send order confirmation email:", emailError);
        }

        // Create post-purchase email sequence
        try {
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

    // NOTE: transaction.refunded event is intentionally NOT handled.
    // All sales are final for digital products. Paddle handles refund
    // communication with customers directly.

    // ============================================
    // SUBSCRIPTION WEBHOOK HANDLERS
    // ============================================

    // Handle subscription created
    if (
      payload.event_type === "subscription.created" ||
      payload.event_type === "subscription.activated"
    ) {
      const data = payload.data as any;
      const paddleSubscriptionId = data.id;
      const paddleCustomerId = data.customer_id;
      const status = data.status;
      const customData = data.custom_data || {};
      const clerkId = customData.clerk_id;

      console.log("Processing subscription.created:", {
        paddleSubscriptionId,
        paddleCustomerId,
        status,
        clerkId,
      });

      if (!clerkId) {
        console.warn("Missing clerk_id in subscription custom data");
        return NextResponse.json({ received: true });
      }

      const supabase = createServerSupabaseClient();

      // Get or create customer
      const { data: customer } = await (supabase as any)
        .from("customers")
        .select("id, email")
        .eq("clerk_id", clerkId)
        .single();

      if (!customer) {
        console.warn("Customer not found for clerk_id:", clerkId);
        return NextResponse.json({ received: true });
      }

      // Find the plan by paddle_price_id
      const priceId = data.items?.[0]?.price?.id;
      let planId = null;
      if (priceId) {
        const { data: plan } = await (supabase as any)
          .from("subscription_plans")
          .select("id")
          .eq("paddle_price_id", priceId)
          .single();
        if (plan) planId = plan.id;
      }

      // Create subscription record
      const { error: subError } = await (supabase as any)
        .from("subscriptions")
        .upsert(
          {
            customer_id: customer.id,
            plan_id: planId,
            paddle_subscription_id: paddleSubscriptionId,
            paddle_customer_id: paddleCustomerId,
            status: status === "active" ? "active" : "trialing",
            current_period_start: data.current_billing_period?.starts_at,
            current_period_end: data.current_billing_period?.ends_at,
          },
          {
            onConflict: "customer_id",
          }
        );

      if (subError) {
        console.error("Error creating subscription:", subError);
      } else {
        console.log("Subscription created successfully");

        // Grant AI credits if this is an AI subscription
        if (planId) {
          const { data: plan } = await (supabase as any)
            .from("subscription_plans")
            .select("tier_slug, monthly_credits, includes_ai_features")
            .eq("id", planId)
            .single();

          if (
            plan?.includes_ai_features &&
            plan?.tier_slug &&
            data.current_billing_period
          ) {
            try {
              const cycleStart = new Date(
                data.current_billing_period.starts_at
              );
              const cycleEnd = new Date(data.current_billing_period.ends_at);
              await grantSubscriptionCredits(
                customer.id,
                plan.tier_slug as "starter" | "pro" | "elite",
                cycleStart,
                cycleEnd
              );
              console.log(
                `Granted ${plan.monthly_credits} credits for ${plan.tier_slug} tier`
              );
            } catch (creditError) {
              console.error(
                "Error granting subscription credits:",
                creditError
              );
            }
          }
        }
      }

      // ============================================
      // AFFILIATE COMMISSION TRACKING FOR SUBSCRIPTIONS
      // ============================================
      const affiliateCode = customData.affiliate_code as string | undefined;
      if (affiliateCode && affiliateCode.trim() !== "") {
        console.log("Checking affiliate code for subscription:", affiliateCode);

        // Get subscription price from Paddle data
        const subscriptionPrice = data.items?.[0]?.price?.unit_price?.amount
          ? parseFloat(data.items[0].price.unit_price.amount) / 100
          : 0;

        if (subscriptionPrice > 0) {
          // ============================================
          // FIRST-TIME CONVERSION CHECK FOR SUBSCRIPTIONS
          // Exclude: renewals, repeat customers, customers with prior purchases
          // ============================================

          // Check if customer already has prior orders or commissions
          let isFirstTimeCustomer = true;

          // Check for prior orders
          const { count: priorOrderCount } = await (supabase as any)
            .from("orders")
            .select("id", { count: "exact", head: true })
            .eq("customer_id", customer.id);

          if (priorOrderCount && priorOrderCount > 0) {
            isFirstTimeCustomer = false;
            console.log(
              "Skipping subscription commission - customer has prior orders"
            );
          }

          // Check if this customer was already converted by any affiliate
          if (isFirstTimeCustomer) {
            const { data: existingConversion } = await (supabase as any)
              .from("affiliate_commissions")
              .select("id")
              .limit(1);

            // Check subscriptions table for prior active subscriptions
            const { count: priorSubCount } = await (supabase as any)
              .from("subscription_events")
              .select("id", { count: "exact", head: true })
              .eq("customer_id", customer.id)
              .eq("event_type", "subscription.created");

            // If there's a prior subscription event (this would be a renewal/re-sub)
            if (
              (priorSubCount && priorSubCount > 1) ||
              (existingConversion && existingConversion.length > 0)
            ) {
              isFirstTimeCustomer = false;
              console.log(
                "Skipping subscription commission - renewal or prior affiliate conversion"
              );
            }
          }

          if (!isFirstTimeCustomer) {
            console.log(
              "Subscription commission skipped - not a first-time conversion"
            );
          } else {
            // Look up affiliate by referral code
            const { data: affiliate } = await (supabase as any)
              .from("affiliates")
              .select(
                "id, commission_rate, status, total_earnings, total_conversions"
              )
              .eq("referral_code", affiliateCode.toUpperCase())
              .single();

            if (affiliate && affiliate.status === "approved") {
              const commissionRate = parseFloat(
                affiliate.commission_rate || 10
              );
              const commissionAmount =
                subscriptionPrice * (commissionRate / 100);

              // Create commission record (subscription doesn't have order_id, so we pass null)
              const { error: commissionError } = await (supabase as any)
                .from("affiliate_commissions")
                .insert({
                  affiliate_id: affiliate.id,
                  order_id: null,
                  order_total: subscriptionPrice,
                  commission_rate: commissionRate,
                  commission_amount: commissionAmount,
                  attribution_source: "referral_link",
                  coupon_code: null,
                  status: "pending",
                });

              if (commissionError) {
                console.error(
                  "Error creating subscription commission:",
                  commissionError
                );
              } else {
                console.log("Subscription commission created:", {
                  affiliateId: affiliate.id,
                  amount: commissionAmount,
                  subscriptionPrice,
                });

                // Update affiliate stats
                await (supabase as any)
                  .from("affiliates")
                  .update({
                    total_earnings:
                      parseFloat(affiliate.total_earnings || 0) +
                      commissionAmount,
                    total_conversions: (affiliate.total_conversions || 0) + 1,
                  })
                  .eq("id", affiliate.id);
              }
            }
          }
        }
      }

      // Log event
      await (supabase as any).from("subscription_events").insert({
        customer_id: customer.id,
        event_type: payload.event_type,
        paddle_event_id: data.id,
        new_status: status,
        metadata: { paddle_subscription_id: paddleSubscriptionId },
      });

      // Send welcome email
      if (customer.email) {
        try {
          const { siteConfig } = await import("@/lib/site-config");
          const { SubscriptionWelcomeEmail } =
            await import("../../../../lib/email/templates/subscription-welcome");

          const settings = await getSystemSettings();

          await sendEmail({
            to: customer.email,
            subject: `Welcome to ${siteConfig.name} Premium! 🎉`,
            react: SubscriptionWelcomeEmail({
              customerName: "Premium Member",
              primaryColor: settings.branding.primaryColor,
            }),
            emailType: "subscription_welcome" as any,
            metadata: { subscriptionId: paddleSubscriptionId },
          });
          console.log("Subscription welcome email sent to:", customer.email);
        } catch (emailError) {
          console.error("Failed to send welcome email:", emailError);
        }
      }
    }

    // Handle subscription updated (status changes, plan changes)
    if (payload.event_type === "subscription.updated") {
      const data = payload.data as any;
      const paddleSubscriptionId = data.id;
      const newStatus = data.status;

      console.log("Processing subscription.updated:", {
        paddleSubscriptionId,
        newStatus,
      });

      const supabase = createServerSupabaseClient();

      // Find existing subscription
      const { data: subscription } = await (supabase as any)
        .from("subscriptions")
        .select("*, customers(*)")
        .eq("paddle_subscription_id", paddleSubscriptionId)
        .single();

      if (!subscription) {
        console.warn("Subscription not found:", paddleSubscriptionId);
        return NextResponse.json({ received: true });
      }

      const oldStatus = subscription.status;

      // Update subscription
      const updateData: any = {
        status: newStatus,
        current_period_start: data.current_billing_period?.starts_at,
        current_period_end: data.current_billing_period?.ends_at,
      };

      // Handle scheduled cancellation
      if (data.scheduled_change?.action === "cancel") {
        updateData.cancel_at_period_end = true;
      }

      // Handle pause
      if (newStatus === "paused") {
        updateData.paused_at = data.paused_at || new Date().toISOString();
      }

      await (supabase as any)
        .from("subscriptions")
        .update(updateData)
        .eq("id", subscription.id);

      // Log event
      await (supabase as any).from("subscription_events").insert({
        subscription_id: subscription.id,
        customer_id: subscription.customer_id,
        event_type: "subscription.updated",
        paddle_event_id: data.id,
        old_status: oldStatus,
        new_status: newStatus,
      });

      console.log("Subscription updated successfully");

      // If subscription renewed (billing period changed), grant new credits
      if (newStatus === "active" && data.current_billing_period) {
        const { data: plan } = await (supabase as any)
          .from("subscription_plans")
          .select("tier_slug, monthly_credits, includes_ai_features")
          .eq("id", subscription.plan_id)
          .single();

        if (plan?.includes_ai_features && plan?.tier_slug) {
          const currentCycleStart = new Date(
            data.current_billing_period.starts_at
          );
          const prevCycleStart = subscription.current_period_start
            ? new Date(subscription.current_period_start)
            : null;

          // Only grant credits if this is a new billing period
          if (!prevCycleStart || currentCycleStart > prevCycleStart) {
            try {
              const cycleEnd = new Date(data.current_billing_period.ends_at);
              await grantSubscriptionCredits(
                subscription.customer_id,
                plan.tier_slug as "starter" | "pro" | "elite",
                currentCycleStart,
                cycleEnd
              );
              console.log(
                `Renewed credits: ${plan.monthly_credits} for ${plan.tier_slug} tier`
              );
            } catch (creditError) {
              console.error("Error granting renewal credits:", creditError);
            }
          }
        }
      }
    }

    // Handle subscription cancelled
    if (payload.event_type === "subscription.canceled") {
      const data = payload.data as any;
      const paddleSubscriptionId = data.id;

      console.log("Processing subscription.canceled:", paddleSubscriptionId);

      const supabase = createServerSupabaseClient();

      const { data: subscription } = await (supabase as any)
        .from("subscriptions")
        .select("*, customers(*)")
        .eq("paddle_subscription_id", paddleSubscriptionId)
        .single();

      if (subscription) {
        await (supabase as any)
          .from("subscriptions")
          .update({
            status: "cancelled",
            cancelled_at: new Date().toISOString(),
          })
          .eq("id", subscription.id);

        // Log event
        await (supabase as any).from("subscription_events").insert({
          subscription_id: subscription.id,
          customer_id: subscription.customer_id,
          event_type: "subscription.canceled",
          paddle_event_id: data.id,
          old_status: subscription.status,
          new_status: "cancelled",
        });

        // Send cancellation email
        const customerEmail = subscription.customers?.email;
        if (customerEmail) {
          try {
            const { siteConfig } = await import("@/lib/site-config");
            const { SubscriptionCancelledEmail } =
              await import("../../../../lib/email/templates/subscription-cancelled");

            const settings = await getSystemSettings();

            await sendEmail({
              to: customerEmail,
              subject: `Your ${siteConfig.name} Premium subscription has been cancelled`,
              react: SubscriptionCancelledEmail({
                customerName: "Member",
                primaryColor: settings.branding.primaryColor,
              }),
              emailType: "subscription_cancelled" as any,
              metadata: { subscriptionId: paddleSubscriptionId },
            });
          } catch (emailError) {
            console.error("Failed to send cancellation email:", emailError);
          }
        }

        console.log("Subscription cancelled successfully");

        // Reset AI credits to free tier
        try {
          await cancelSubscriptionCredits(subscription.customer_id);
          console.log("AI credits reset for cancelled subscription");
        } catch (creditError) {
          console.error("Error resetting subscription credits:", creditError);
        }
      }
    }

    // Handle subscription paused
    if (payload.event_type === "subscription.paused") {
      const data = payload.data as any;
      const paddleSubscriptionId = data.id;

      console.log("Processing subscription.paused:", paddleSubscriptionId);

      const supabase = createServerSupabaseClient();

      const { data: subscription } = await (supabase as any)
        .from("subscriptions")
        .select("*")
        .eq("paddle_subscription_id", paddleSubscriptionId)
        .single();

      if (subscription) {
        await (supabase as any)
          .from("subscriptions")
          .update({
            status: "paused",
            paused_at: new Date().toISOString(),
          })
          .eq("id", subscription.id);

        await (supabase as any).from("subscription_events").insert({
          subscription_id: subscription.id,
          customer_id: subscription.customer_id,
          event_type: "subscription.paused",
          old_status: subscription.status,
          new_status: "paused",
        });

        console.log("Subscription paused successfully");
      }
    }

    // Handle subscription resumed
    if (payload.event_type === "subscription.resumed") {
      const data = payload.data as any;
      const paddleSubscriptionId = data.id;

      console.log("Processing subscription.resumed:", paddleSubscriptionId);

      const supabase = createServerSupabaseClient();

      const { data: subscription } = await (supabase as any)
        .from("subscriptions")
        .select("*")
        .eq("paddle_subscription_id", paddleSubscriptionId)
        .single();

      if (subscription) {
        await (supabase as any)
          .from("subscriptions")
          .update({
            status: "active",
            paused_at: null,
            resumed_at: new Date().toISOString(),
          })
          .eq("id", subscription.id);

        await (supabase as any).from("subscription_events").insert({
          subscription_id: subscription.id,
          customer_id: subscription.customer_id,
          event_type: "subscription.resumed",
          old_status: "paused",
          new_status: "active",
        });

        console.log("Subscription resumed successfully");
      }
    }

    // Handle subscription past_due (payment failed)
    if (payload.event_type === "subscription.past_due") {
      const data = payload.data as any;
      const paddleSubscriptionId = data.id;

      console.log("Processing subscription.past_due:", paddleSubscriptionId);

      const supabase = createServerSupabaseClient();

      const { data: subscription } = await (supabase as any)
        .from("subscriptions")
        .select("*, customers(*)")
        .eq("paddle_subscription_id", paddleSubscriptionId)
        .single();

      if (subscription) {
        // Set grace period (7 days)
        const gracePeriodEnds = new Date();
        gracePeriodEnds.setDate(gracePeriodEnds.getDate() + 7);

        await (supabase as any)
          .from("subscriptions")
          .update({
            status: "past_due",
            failed_payment_count: (subscription.failed_payment_count || 0) + 1,
            grace_period_ends_at: gracePeriodEnds.toISOString(),
          })
          .eq("id", subscription.id);

        await (supabase as any).from("subscription_events").insert({
          subscription_id: subscription.id,
          customer_id: subscription.customer_id,
          event_type: "subscription.past_due",
          old_status: subscription.status,
          new_status: "past_due",
          metadata: { grace_period_ends_at: gracePeriodEnds.toISOString() },
        });

        // Send payment failed email
        const customerEmail = subscription.customers?.email;
        if (customerEmail) {
          try {
            const { SubscriptionPaymentFailedEmail } =
              await import("../../../../lib/email/templates/subscription-payment-failed");

            const settings = await getSystemSettings();

            await sendEmail({
              to: customerEmail,
              subject: "Action Required: Your payment failed",
              react: SubscriptionPaymentFailedEmail({
                customerName: "Member",
                gracePeriodEndsAt: gracePeriodEnds.toISOString(),
                primaryColor: settings.branding.primaryColor,
              }),
              emailType: "subscription_payment_failed" as any,
              metadata: { subscriptionId: paddleSubscriptionId },
            });
          } catch (emailError) {
            console.error("Failed to send payment failed email:", emailError);
          }
        }

        console.log("Subscription marked as past_due");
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
