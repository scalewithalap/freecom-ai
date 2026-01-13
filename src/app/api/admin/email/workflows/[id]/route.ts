import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server config error" }, { status: 500 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  // Get campaign
  const { data: campaign, error: campaignError } = await supabase
    .from("email_drip_campaigns")
    .select("*")
    .eq("id", params.id)
    .single();

  if (campaignError) {
    return NextResponse.json({ error: campaignError.message }, { status: 500 });
  }

  // Get steps
  const { data: steps, error: stepsError } = await supabase
    .from("email_drip_steps")
    .select("*")
    .eq("drip_campaign_id", params.id)
    .order("step_order", { ascending: true });

  if (stepsError) {
    return NextResponse.json({ error: stepsError.message }, { status: 500 });
  }

  return NextResponse.json({ campaign, steps });
}

export async function PUT(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server config error" }, { status: 500 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const body = await req.json();
  const { steps } = body; // Array of step objects

  // Delete existing steps (simplest way to handle reordering/deletion)
  // In prod, you might want to soft delete or update to preserve history, but for MVP this is fine.
  await supabase
    .from("email_drip_steps")
    .delete()
    .eq("drip_campaign_id", params.id);

  if (steps && steps.length > 0) {
    const stepsToInsert = steps.map((step: any, index: number) => ({
      drip_campaign_id: params.id,
      step_order: index + 1,
      subject: step.subject,
      delay_days: step.delay_days || 0,
      delay_hours: step.delay_hours || 0,
      html_content: step.html_content || "",
      step_name: step.step_name
    }));

    const { error } = await supabase
      .from("email_drip_steps")
      .insert(stepsToInsert);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true });
}
