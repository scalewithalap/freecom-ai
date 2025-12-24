/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import webpush from "web-push";

// Configure web-push with VAPID keys
// These should be generated once and stored in environment variables
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(
    "mailto:contact@zeroheadache.co",
    vapidPublicKey,
    vapidPrivateKey
  );
}

interface SendPushBody {
  userId?: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

// POST /api/notifications/push/send - Send push notification to user
export async function POST(req: NextRequest) {
  try {
    // Only allow admin or system to send push notifications
    const { userId: authUserId } = await auth();
    if (!authUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await currentUser();
    const userEmail = user?.emailAddresses[0]?.emailAddress;
    const ADMIN_EMAILS = ["scalewithalap@gmail.com"];
    const isAdmin = userEmail && ADMIN_EMAILS.includes(userEmail);

    // Allow self-send for testing or admin for broadcast
    const body: SendPushBody = await req.json();
    const { userId, title, body: message, url, tag } = body;

    const targetUserId = userId || authUserId;

    // Non-admins can only send to themselves
    if (!isAdmin && targetUserId !== authUserId) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and body are required" },
        { status: 400 }
      );
    }

    if (!vapidPublicKey || !vapidPrivateKey) {
      return NextResponse.json(
        { error: "Push notifications not configured" },
        { status: 500 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get user's push subscriptions
    const { data: subscriptions, error } = await (supabase as any)
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", targetUserId);

    if (error) throw error;

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({
        success: false,
        message: "No push subscriptions found for user",
      });
    }

    const payload = JSON.stringify({
      title,
      body: message,
      url,
      tag,
    });

    // Send to all user's devices
    const results = await Promise.allSettled(
      subscriptions.map(
        (sub: { endpoint: string; p256dh: string; auth: string }) =>
          webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            payload
          )
      )
    );

    const successCount = results.filter((r) => r.status === "fulfilled").length;
    const failedCount = results.filter((r) => r.status === "rejected").length;

    // Remove failed subscriptions (they may be expired)
    const failedIndexes = results
      .map((r, i) => (r.status === "rejected" ? i : -1))
      .filter((i) => i !== -1);

    for (const idx of failedIndexes) {
      const sub = subscriptions[idx];
      await (supabase as any)
        .from("push_subscriptions")
        .delete()
        .eq("endpoint", sub.endpoint);
    }

    return NextResponse.json({
      success: true,
      sent: successCount,
      failed: failedCount,
    });
  } catch (error) {
    console.error("Error sending push notification:", error);
    return NextResponse.json(
      { error: "Failed to send push notification" },
      { status: 500 }
    );
  }
}
