import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface EventCount {
  event_type: string;
  email_type: string;
  count: number;
}

// GET /api/admin/email/analytics - Get email analytics
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    // Get subscriber counts by status

    const { data: subscribers } = await (supabase as any)
      .from("email_subscribers")
      .select("status, source");

    // Get email event counts

    const { data: events } = await (supabase as any)
      .from("email_events")
      .select("event_type, email_type, created_at");

    // Get abandoned cart stats

    const { data: abandonedCarts } = await (supabase as any)
      .from("abandoned_carts")
      .select("recovered, recovery_emails_sent, created_at");

    // Calculate subscriber stats
    const subscriberStats = {
      total: subscribers?.length || 0,
      active:
        subscribers?.filter((s: { status: string }) => s.status === "active")
          .length || 0,
      unsubscribed:
        subscribers?.filter(
          (s: { status: string }) => s.status === "unsubscribed"
        ).length || 0,
      bounced:
        subscribers?.filter((s: { status: string }) => s.status === "bounced")
          .length || 0,
      bySource: {
        popup:
          subscribers?.filter((s: { source: string }) => s.source === "popup")
            .length || 0,
        footer:
          subscribers?.filter((s: { source: string }) => s.source === "footer")
            .length || 0,
        checkout:
          subscribers?.filter(
            (s: { source: string }) => s.source === "checkout"
          ).length || 0,
        signup:
          subscribers?.filter((s: { source: string }) => s.source === "signup")
            .length || 0,
      },
    };

    // Calculate email stats
    const emailEvents = events || [];
    const emailStats = {
      sent: emailEvents.filter(
        (e: { event_type: string }) => e.event_type === "sent"
      ).length,
      opened: emailEvents.filter(
        (e: { event_type: string }) => e.event_type === "opened"
      ).length,
      clicked: emailEvents.filter(
        (e: { event_type: string }) => e.event_type === "clicked"
      ).length,
      bounced: emailEvents.filter(
        (e: { event_type: string }) => e.event_type === "bounced"
      ).length,
      unsubscribed: emailEvents.filter(
        (e: { event_type: string }) => e.event_type === "unsubscribed"
      ).length,
    };

    // Calculate rates
    const openRate =
      emailStats.sent > 0
        ? ((emailStats.opened / emailStats.sent) * 100).toFixed(1)
        : "0";
    const clickRate =
      emailStats.opened > 0
        ? ((emailStats.clicked / emailStats.opened) * 100).toFixed(1)
        : "0";
    const bounceRate =
      emailStats.sent > 0
        ? ((emailStats.bounced / emailStats.sent) * 100).toFixed(1)
        : "0";

    // Email performance by type
    const emailTypes = [
      "welcome",
      "order_confirmation",
      "abandoned_cart",
      "post_purchase",
    ];
    const performanceByType = emailTypes.map((type) => {
      const typeEvents = emailEvents.filter(
        (e: { email_type: string }) => e.email_type === type
      );
      const sent = typeEvents.filter(
        (e: { event_type: string }) => e.event_type === "sent"
      ).length;
      const opened = typeEvents.filter(
        (e: { event_type: string }) => e.event_type === "opened"
      ).length;
      const clicked = typeEvents.filter(
        (e: { event_type: string }) => e.event_type === "clicked"
      ).length;

      return {
        type,
        sent,
        opened,
        clicked,
        openRate: sent > 0 ? ((opened / sent) * 100).toFixed(1) : "0",
        clickRate: opened > 0 ? ((clicked / opened) * 100).toFixed(1) : "0",
      };
    });

    // Abandoned cart stats
    const carts = abandonedCarts || [];
    const abandonedCartStats = {
      total: carts.length,
      recovered: carts.filter((c: { recovered: boolean }) => c.recovered)
        .length,
      pending: carts.filter((c: { recovered: boolean }) => !c.recovered).length,
      recoveryRate:
        carts.length > 0
          ? (
              (carts.filter((c: { recovered: boolean }) => c.recovered).length /
                carts.length) *
              100
            ).toFixed(1)
          : "0",
    };

    return NextResponse.json({
      subscriberStats,
      emailStats: {
        ...emailStats,
        openRate,
        clickRate,
        bounceRate,
      },
      performanceByType,
      abandonedCartStats,
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
