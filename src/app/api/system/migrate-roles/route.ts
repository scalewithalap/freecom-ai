import { NextResponse } from "next/server";
import { runMigration } from "@/lib/db-migrate";
import fs from 'fs';
import path from 'path';
import { Client } from 'pg';

export async function POST(req: Request) {
  try {
    const { connectionString } = await req.json();

    if (!connectionString) {
      return NextResponse.json(
        { success: false, error: "Connection string is required" },
        { status: 400 }
      );
    }

    const client = new Client({
        connectionString,
        ssl: { rejectUnauthorized: false }
    });

    await client.connect();

    const schemaPath = path.join(process.cwd(), 'supabase', 'team_roles.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    await client.query(sql);
    await client.end();

    return NextResponse.json({ success: true, message: "Roles migration completed" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
