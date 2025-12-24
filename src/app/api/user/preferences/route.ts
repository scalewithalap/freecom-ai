import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";

// GET /api/user/preferences - Get user preferences (stored in user metadata)
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get preferences from Clerk user metadata
    let preferences = {
      orderUpdates: true,
      promotionalEmails: true,
      newsletter: true,
      productReleases: true,
    };
    let has2FA = false;

    try {
      const client = await clerkClient();
      const clerkUser = await client.users.getUser(userId);
      has2FA = clerkUser.twoFactorEnabled || false;

      // Get preferences from user private metadata
      const storedPrefs = clerkUser.privateMetadata?.emailPreferences as
        | Record<string, boolean>
        | undefined;
      if (storedPrefs) {
        preferences = {
          orderUpdates: storedPrefs.orderUpdates ?? true,
          promotionalEmails: storedPrefs.promotionalEmails ?? true,
          newsletter: storedPrefs.newsletter ?? true,
          productReleases: storedPrefs.productReleases ?? true,
        };
      }
    } catch (error) {
      console.error("Error fetching Clerk user:", error);
    }

    return NextResponse.json({ preferences, has2FA });
  } catch (error) {
    console.error("Error fetching preferences:", error);
    return NextResponse.json(
      { error: "Failed to fetch preferences" },
      { status: 500 }
    );
  }
}

// PUT /api/user/preferences - Update user preferences
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { orderUpdates, promotionalEmails, newsletter, productReleases } =
      body;

    // Store preferences in Clerk user private metadata
    try {
      const client = await clerkClient();
      await client.users.updateUser(userId, {
        privateMetadata: {
          emailPreferences: {
            orderUpdates,
            promotionalEmails,
            newsletter,
            productReleases,
          },
        },
      });
    } catch (error) {
      console.error("Error updating Clerk user:", error);
      return NextResponse.json(
        { error: "Failed to save preferences" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error saving preferences:", error);
    return NextResponse.json(
      { error: "Failed to save preferences" },
      { status: 500 }
    );
  }
}
