import { NextRequest, NextResponse } from "next/server";
import { unsubscribeEmail, isValidEmail } from "@/lib/email";

// POST /api/email/unsubscribe - Unsubscribe from newsletter
export async function POST(req: NextRequest) {
  try {
    const { email, reason } = await req.json();

    // Validate email
    if (!email || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    // Unsubscribe
    const result = await unsubscribeEmail(email.toLowerCase().trim(), reason);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to unsubscribe" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "You have been unsubscribed successfully.",
    });
  } catch (error) {
    console.error("Unsubscribe error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

// GET /api/email/unsubscribe?email=xxx - Unsubscribe page redirect
export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email");
  
  if (!email) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Redirect to unsubscribe confirmation page
  return NextResponse.redirect(
    new URL(`/unsubscribe?email=${encodeURIComponent(email)}`, req.url)
  );
}
