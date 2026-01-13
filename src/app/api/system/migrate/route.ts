import { NextResponse } from "next/server";
import { runMigration } from "@/lib/db-migrate";

export async function POST(req: Request) {
  try {
    const { connectionString } = await req.json();

    if (!connectionString) {
      return NextResponse.json(
        { success: false, error: "Connection string is required" },
        { status: 400 }
      );
    }

    // Basic validation of connection string format
    if (!connectionString.startsWith("postgres://") && !connectionString.startsWith("postgresql://")) {
       return NextResponse.json(
        { success: false, error: "Invalid connection string format" },
        { status: 400 }
      );
    }

    const result = await runMigration(connectionString);

    if (result.success) {
      return NextResponse.json({ success: true, message: "Migration completed successfully" });
    } else {
      return NextResponse.json({ success: false, error: result.error }, { status: 500 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
