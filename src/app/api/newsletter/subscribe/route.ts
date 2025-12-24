import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isValidEmail } from "@/lib/validation";

// POST /api/newsletter/subscribe - Subscribe to newsletter
export async function POST(req: NextRequest) {
  try {
    const { email, postId, source = "blog" } = await req.json();

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if already subscribed

    const { data: existing } = await (supabase as any)
      .from("blog_newsletter_signups")
      .select("id, unsubscribed")
      .eq("email", email.toLowerCase())
      .single();

    if (existing) {
      if (existing.unsubscribed) {
        // Re-subscribe

        await (supabase as any)
          .from("blog_newsletter_signups")
          .update({
            unsubscribed: false,
            unsubscribed_at: null,
            subscribed_at: new Date().toISOString(),
            post_id: postId || null,
            source,
          })
          .eq("id", existing.id);

        return NextResponse.json({
          message: "Welcome back! You're subscribed again.",
        });
      }
      return NextResponse.json({
        message: "You're already subscribed!",
      });
    }

    // Create new subscription

    const { error } = await (supabase as any)
      .from("blog_newsletter_signups")
      .insert({
        email: email.toLowerCase(),
        post_id: postId || null,
        source,
      });

    if (error) {
      console.error("Newsletter signup error:", error);
      return NextResponse.json(
        { error: "Failed to subscribe. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Welcome! You'll receive our best content soon.",
    });
  } catch (error) {
    console.error("Newsletter signup error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
