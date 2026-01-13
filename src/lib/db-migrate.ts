import { Client } from 'pg';
import fs from 'fs';
import path from 'path';

export async function runMigration(connectionString: string) {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false } // Supabase requires SSL, usually self-signed or CA check
  });

  try {
    await client.connect();

    const schemaPath = path.join(process.cwd(), 'supabase', 'full_schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');

    // Split by statement if needed, or run as one block.
    // pg driver can handle multiple statements in one query usually.
    await client.query(sql);

    return { success: true };
  } catch (error: any) {
    console.error('Migration failed:', error);
    return { success: false, error: error.message };
  } finally {
    await client.end();
  }
}
