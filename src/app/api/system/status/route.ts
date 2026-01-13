import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  // If env vars are missing, definitely not installed
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ isInstalled: false });
  }

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // Try to select from system_settings. If table doesn't exist, this will error.
    const { error } = await supabase.from('system_settings').select('key').limit(1);

    if (error) {
      // If error code is '42P01' (undefined_table), it's not installed.
      if (error.code === '42P01') {
        return NextResponse.json({ isInstalled: false });
      }
      // Other errors might imply connection issues, but we'll assume not installed or broken.
      return NextResponse.json({ isInstalled: false, error: error.message });
    }

    // If no error, table exists -> Installed.
    return NextResponse.json({ isInstalled: true });
  } catch (error) {
    return NextResponse.json({ isInstalled: false });
  }
}
