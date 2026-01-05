import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";

interface EmailPreferences {
  orderUpdates: boolean;
  promotionalEmails: boolean;
  newsletter: boolean;
  productReleases: boolean;
}

interface RegionalPreferences {
  timezone: string; // IANA timezone e.g., "America/New_York"
  dateFormat: "short" | "medium" | "long"; // "1/5/26", "Jan 5, 2026", "January 5, 2026"
  timeFormat: "12h" | "24h";
}

const DEFAULT_EMAIL_PREFERENCES: EmailPreferences = {
  orderUpdates: true,
  promotionalEmails: true,
  newsletter: true,
  productReleases: true,
};

const DEFAULT_REGIONAL_PREFERENCES: RegionalPreferences = {
  timezone: "UTC",
  dateFormat: "medium",
  timeFormat: "12h",
};

// GET /api/user/preferences - Get user preferences (stored in user metadata)
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let preferences = { ...DEFAULT_EMAIL_PREFERENCES };
    let regionalPreferences = { ...DEFAULT_REGIONAL_PREFERENCES };
    let has2FA = false;

    try {
      const client = await clerkClient();
      const clerkUser = await client.users.getUser(userId);
      has2FA = clerkUser.twoFactorEnabled || false;

      // Get email preferences from user private metadata
      const storedEmailPrefs = clerkUser.privateMetadata?.emailPreferences as
        | Partial<EmailPreferences>
        | undefined;
      if (storedEmailPrefs) {
        preferences = {
          orderUpdates: storedEmailPrefs.orderUpdates ?? true,
          promotionalEmails: storedEmailPrefs.promotionalEmails ?? true,
          newsletter: storedEmailPrefs.newsletter ?? true,
          productReleases: storedEmailPrefs.productReleases ?? true,
        };
      }

      // Get regional preferences from user private metadata
      const storedRegionalPrefs = clerkUser.privateMetadata
        ?.regionalPreferences as Partial<RegionalPreferences> | undefined;
      if (storedRegionalPrefs) {
        regionalPreferences = {
          timezone: storedRegionalPrefs.timezone || "UTC",
          dateFormat: storedRegionalPrefs.dateFormat || "medium",
          timeFormat: storedRegionalPrefs.timeFormat || "12h",
        };
      }
    } catch (error) {
      console.error("Error fetching Clerk user:", error);
    }

    return NextResponse.json({ preferences, regionalPreferences, has2FA });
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
    const {
      // Email preferences
      orderUpdates,
      promotionalEmails,
      newsletter,
      productReleases,
      // Regional preferences
      timezone,
      dateFormat,
      timeFormat,
    } = body;

    try {
      const client = await clerkClient();
      const clerkUser = await client.users.getUser(userId);

      // Get existing metadata
      const existingEmailPrefs =
        (clerkUser.privateMetadata
          ?.emailPreferences as Partial<EmailPreferences>) || {};
      const existingRegionalPrefs =
        (clerkUser.privateMetadata
          ?.regionalPreferences as Partial<RegionalPreferences>) || {};

      // Merge with new values (only update if provided)
      const newEmailPrefs: EmailPreferences = {
        orderUpdates: orderUpdates ?? existingEmailPrefs.orderUpdates ?? true,
        promotionalEmails:
          promotionalEmails ?? existingEmailPrefs.promotionalEmails ?? true,
        newsletter: newsletter ?? existingEmailPrefs.newsletter ?? true,
        productReleases:
          productReleases ?? existingEmailPrefs.productReleases ?? true,
      };

      const newRegionalPrefs: RegionalPreferences = {
        timezone: timezone ?? existingRegionalPrefs.timezone ?? "UTC",
        dateFormat: dateFormat ?? existingRegionalPrefs.dateFormat ?? "medium",
        timeFormat: timeFormat ?? existingRegionalPrefs.timeFormat ?? "12h",
      };

      await client.users.updateUser(userId, {
        privateMetadata: {
          ...clerkUser.privateMetadata,
          emailPreferences: newEmailPrefs,
          regionalPreferences: newRegionalPrefs,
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
