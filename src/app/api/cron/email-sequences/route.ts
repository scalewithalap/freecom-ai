import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email";
import { PostPurchaseEmail } from "@/lib/email/templates/post-purchase";

// Cron secret for authentication
const CRON_SECRET = process.env.CRON_SECRET;

// Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Default product recommendations
const DEFAULT_RECOMMENDATIONS = [
  {
    name: "The Productivity Stack",
    description: "Systems and templates for 10x productivity",
    price: 29,
    url: "https://zeroheadache.com/shop",
  },
  {
    name: "AI Business Blueprint",
    description: "Leverage AI to automate your business",
    price: 49,
    url: "https://zeroheadache.com/shop",
  },
];

interface EmailSequence {
  id: string;
  email: string;
  sequence_name: string;
  step: number;
  last_sent_at: string | null;
  completed: boolean;
  started_at: string;
  metadata: {
    product_name?: string;
    first_name?: string;
  };
}

// POST /api/cron/email-sequences - Process email sequences (welcome, post-purchase, etc.)
export async function POST(req: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = req.headers.get("authorization");
    if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get active sequences that are due for next email
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: sequences, error } = await (supabase as any)
      .from("email_sequences")
      .select("*")
      .eq("completed", false);

    if (error) {
      console.error("Error fetching sequences:", error);
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    const now = Date.now();
    let emailsSent = 0;

    for (const sequence of sequences as EmailSequence[]) {
      if (!sequence.email) continue;

      const sequenceAge = now - new Date(sequence.started_at).getTime();
      const daysSinceStart = sequenceAge / (1000 * 60 * 60 * 24);

      let shouldSendEmail = false;
      let nextStep = sequence.step;

      // Determine if we should send the next email in the sequence
      if (sequence.sequence_name === "post_purchase") {
        // Post-purchase sequence: Day 1, Day 7
        if (sequence.step === 0 && daysSinceStart >= 1) {
          shouldSendEmail = true;
          nextStep = 1;
        } else if (sequence.step === 1 && daysSinceStart >= 7) {
          shouldSendEmail = true;
          nextStep = 2;
        }
      } else if (sequence.sequence_name === "welcome") {
        // Welcome sequence: Day 0 (immediate), Day 3, Day 7
        if (sequence.step === 0 && daysSinceStart >= 3) {
          shouldSendEmail = true;
          nextStep = 1;
        } else if (sequence.step === 1 && daysSinceStart >= 7) {
          shouldSendEmail = true;
          nextStep = 2;
        }
      }

      if (shouldSendEmail) {
        let result = { success: false };

        if (sequence.sequence_name === "post_purchase") {
          result = await sendEmail({
            to: sequence.email,
            subject: getPostPurchaseSubject(nextStep),
            react: PostPurchaseEmail({
              firstName: sequence.metadata?.first_name,
              purchasedProduct: sequence.metadata?.product_name || "your recent purchase",
              recommendations: DEFAULT_RECOMMENDATIONS,
            }),
            emailType: "post_purchase",
            metadata: {
              sequenceId: sequence.id,
              step: nextStep,
            },
          });
        }

        if (result.success) {
          const isCompleted = 
            (sequence.sequence_name === "post_purchase" && nextStep >= 2) ||
            (sequence.sequence_name === "welcome" && nextStep >= 2);

          // Update sequence
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any)
            .from("email_sequences")
            .update({
              step: nextStep,
              last_sent_at: new Date().toISOString(),
              completed: isCompleted,
            })
            .eq("id", sequence.id);

          emailsSent++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      processed: sequences?.length || 0,
      emailsSent,
    });
  } catch (error) {
    console.error("Cron error:", error);
    return NextResponse.json({ error: "Cron job failed" }, { status: 500 });
  }
}

// GET endpoint for Vercel Cron
export async function GET(req: NextRequest) {
  return POST(req);
}

function getPostPurchaseSubject(step: number): string {
  switch (step) {
    case 1:
      return "How's it going with your purchase? 📚";
    case 2:
      return "You might also like these... 🎯";
    default:
      return "A special offer just for you!";
  }
}
