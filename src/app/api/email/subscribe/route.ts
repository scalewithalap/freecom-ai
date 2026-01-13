import { NextRequest, NextResponse } from "next/server";
import { addSubscriber, sendEmail, isValidEmail } from "@/lib/email";
import { WelcomeEmail } from "@/lib/email/templates/welcome";
import { siteConfig } from "@/lib/site-config";
import { getSystemSettings } from "@/lib/dynamic-config";

// POST /api/email/subscribe - Subscribe to newsletter
export async function POST(req: NextRequest) {
  try {
    const { email, firstName, source = "footer" } = await req.json();

    // Validate email
    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    // Validate source
    const validSources = ["popup", "footer", "checkout", "signup"];
    const subscriberSource = validSources.includes(source) ? source : "footer";

    // Add subscriber to database
    const result = await addSubscriber({
      email: email.toLowerCase().trim(),
      firstName: firstName?.trim(),
      source: subscriberSource as "popup" | "footer" | "checkout" | "signup",
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to subscribe" },
        { status: 500 }
      );
    }

    // Send welcome email if new subscriber
    if (result.isNew) {
      const settings = await getSystemSettings();
      await sendEmail({
        to: email,
        subject: `Welcome to ${siteConfig.name}! 🚀`,
        react: WelcomeEmail({
          firstName,
          primaryColor: settings.branding.primaryColor,
        }),
        emailType: "welcome",
        metadata: { source: subscriberSource },
      });
    }

    return NextResponse.json({
      success: true,
      message: result.isNew
        ? "Thanks for subscribing! Check your inbox for a welcome email."
        : "You're already subscribed!",
      isNew: result.isNew,
    });
  } catch (error) {
    console.error("Subscribe error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
