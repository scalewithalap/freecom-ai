import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Re-export types from generated database types for convenience
export type { Database };

// Convenience type helpers
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type InsertTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

// Named types for common tables
export type Customer = Tables<"customers">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;
export type Purchase = Tables<"purchases">;
export type Product = Tables<"products">;

// Environment variables with validation
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Validation flags
let _isConfigured = false;
let _configError: string | null = null;

// Validate configuration at module load time
if (!supabaseUrl) {
  _configError = "Missing NEXT_PUBLIC_SUPABASE_URL environment variable";
  console.error(`❌ Supabase: ${_configError}`);
} else if (!supabaseAnonKey) {
  _configError = "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable";
  console.error(`❌ Supabase: ${_configError}`);
} else {
  _isConfigured = true;
}

// Lazy-initialized client to defer errors until actual use
let _supabaseClient: SupabaseClient<Database> | null = null;

/**
 * Get the Supabase client instance (singleton)
 * Throws an error if Supabase is not configured
 */
export function getSupabaseClient(): SupabaseClient<Database> {
  if (_supabaseClient) {
    return _supabaseClient;
  }

  if (!_isConfigured || !supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      _configError || "Supabase is not configured. Check environment variables."
    );
  }

  _supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);
  return _supabaseClient;
}

/**
 * Legacy export for backwards compatibility
 * Uses a getter to lazily initialize and provide helpful errors
 */
export const supabase: SupabaseClient<Database> = new Proxy(
  {} as SupabaseClient<Database>,
  {
    get(_target, prop) {
      const client = getSupabaseClient();
      const value = client[prop as keyof SupabaseClient<Database>];
      if (typeof value === "function") {
        return value.bind(client);
      }
      return value;
    },
  }
);

/**
 * Check if Supabase is properly configured
 */
export function isSupabaseConfigured(): boolean {
  return _isConfigured;
}

/**
 * Get configuration error message (if any)
 */
export function getSupabaseConfigError(): string | null {
  return _configError;
}
