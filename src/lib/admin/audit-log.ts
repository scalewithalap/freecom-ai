/**
 * Admin Audit Logging Utility
 *
 * Logs all admin actions for compliance and debugging.
 * All logs are stored in the admin_audit_logs table.
 */

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { headers } from "next/headers";

export type AuditAction =
  | "create_order"
  | "update_order"
  | "create_product"
  | "update_product"
  | "delete_product"
  | "update_product_price"
  | "create_discount"
  | "update_discount"
  | "delete_discount"
  | "approve_affiliate"
  | "reject_affiliate"
  | "update_affiliate"
  | "process_payout"
  | "update_subscription"
  | "cancel_subscription"
  | "update_site_settings"
  | "send_campaign"
  | "update_customer"
  | "admin_login"
  | "other";

export type TargetType =
  | "order"
  | "product"
  | "bundle"
  | "discount_code"
  | "affiliate"
  | "customer"
  | "subscription"
  | "campaign"
  | "site_settings"
  | "other";

export interface AuditLogParams {
  adminEmail: string;
  adminId?: string;
  action: AuditAction | string;
  targetType: TargetType | string;
  targetId?: string;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

/**
 * Log an admin action to the audit trail
 */
export async function logAdminAction({
  adminEmail,
  adminId,
  action,
  targetType,
  targetId,
  oldValue,
  newValue,
  metadata = {},
}: AuditLogParams): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createServerSupabaseClient();

    // Get request headers for IP and user agent
    const headersList = await headers();
    const ipAddress =
      headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headersList.get("x-real-ip") ||
      "unknown";
    const userAgent = headersList.get("user-agent") || "unknown";

    const { error } = await (supabase as any).from("admin_audit_logs").insert({
      admin_email: adminEmail,
      admin_id: adminId || null,
      action,
      target_type: targetType,
      target_id: targetId || null,
      old_value: oldValue || null,
      new_value: newValue || null,
      ip_address: ipAddress,
      user_agent: userAgent,
      metadata,
    });

    if (error) {
      console.error("Audit log error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Audit logging failed:", error);
    // Don't throw - audit logging should never break the main operation
    return { success: false, error: String(error) };
  }
}

/**
 * Helper to create audit log with request context
 * Use this in API routes after verifying admin
 */
export function createAuditLogger(adminEmail: string, adminId?: string) {
  return {
    log: (params: Omit<AuditLogParams, "adminEmail" | "adminId">) =>
      logAdminAction({ ...params, adminEmail, adminId }),
  };
}
