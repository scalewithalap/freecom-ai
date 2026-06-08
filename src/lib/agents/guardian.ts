import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AuditEntry, SessionMode } from "./types";

// ============================================================================
// GUARDIAN — Budget enforcement, kill switch, audit logging
// NOT an approval gate — approvals are handled by session mode.
// ============================================================================

export class Guardian {
  private supabase = createServerSupabaseClient();

  /**
   * Check if the proposed cost fits within session + monthly budgets.
   */
  async checkBudget(
    sessionId: string,
    proposedCost: number
  ): Promise<{
    allowed: boolean;
    reason?: string;
    session_remaining?: number;
    monthly_remaining?: number;
  }> {
    // Get session budget
    const { data: session } = await (this.supabase as any)
      .from("agent_sessions")
      .select("budget_limit_usd, budget_spent_usd")
      .eq("id", sessionId)
      .single();

    if (session?.budget_limit_usd) {
      const sessionRemaining = session.budget_limit_usd - session.budget_spent_usd;
      if (proposedCost > sessionRemaining) {
        return {
          allowed: false,
          reason: `Session budget exhausted. Remaining: $${sessionRemaining.toFixed(4)}, Proposed: $${proposedCost.toFixed(4)}`,
          session_remaining: sessionRemaining,
        };
      }
    }

    // Get monthly budget
    const { data: settings } = await (this.supabase as any)
      .from("agent_settings")
      .select("monthly_budget_cap_usd, budget_warning_threshold_pct")
      .limit(1)
      .single();

    if (settings?.monthly_budget_cap_usd) {
      const yearMonth = new Date().toISOString().slice(0, 7); // '2026-06'
      const { data: monthly } = await (this.supabase as any)
        .from("agent_monthly_costs")
        .select("total_cost_usd")
        .eq("year_month", yearMonth)
        .single();

      const monthlySpent = monthly?.total_cost_usd || 0;
      const monthlyRemaining = settings.monthly_budget_cap_usd - monthlySpent;

      if (proposedCost > monthlyRemaining) {
        return {
          allowed: false,
          reason: `Monthly budget cap reached. Cap: $${settings.monthly_budget_cap_usd}, Spent: $${monthlySpent.toFixed(4)}`,
          monthly_remaining: monthlyRemaining,
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Check if a tool action is state-modifying.
   * Used by the runtime in supervised mode to decide whether to pause.
   */
  async isStateModifying(toolName: string): Promise<boolean> {
    const { data: tool } = await (this.supabase as any)
      .from("agent_tools")
      .select("is_state_modifying")
      .eq("name", toolName)
      .single();

    return tool?.is_state_modifying ?? false;
  }

  /**
   * Should the runtime pause for approval?
   * Only pauses in supervised mode + state-modifying action.
   */
  async shouldPause(sessionMode: SessionMode, toolName: string): Promise<boolean> {
    if (sessionMode === "autonomous") return false;
    return this.isStateModifying(toolName);
  }

  /**
   * Emergency stop — immediately cancel ALL running agent sessions.
   */
  async emergencyStop(reason: string): Promise<{ cancelled_count: number }> {
    const { data: runningSessions } = await (this.supabase as any)
      .from("agent_sessions")
      .select("id")
      .in("status", ["running", "planning", "waiting_approval"]);

    const ids = (runningSessions || []).map((s: { id: string }) => s.id);

    if (ids.length > 0) {
      await (this.supabase as any)
        .from("agent_sessions")
        .update({
          status: "cancelled",
          completed_at: new Date().toISOString(),
          metadata: { emergency_stop: true, reason },
        })
        .in("id", ids);

      // Cancel all running runs
      await (this.supabase as any)
        .from("agent_runs")
        .update({ status: "cancelled" })
        .in("session_id", ids)
        .in("status", ["running", "thinking", "tool_calling", "waiting_approval"]);
    }

    // Audit log
    await this.auditLog({
      actor_type: "system",
      action: "emergency_stop",
      details: { reason, cancelled_sessions: ids.length },
      risk_level: "critical",
    });

    return { cancelled_count: ids.length };
  }

  /**
   * Kill a single session.
   */
  async killSession(sessionId: string, reason: string): Promise<void> {
    await (this.supabase as any)
      .from("agent_sessions")
      .update({
        status: "cancelled",
        completed_at: new Date().toISOString(),
        metadata: { killed: true, reason },
      })
      .eq("id", sessionId);

    await (this.supabase as any)
      .from("agent_runs")
      .update({ status: "cancelled" })
      .eq("session_id", sessionId)
      .in("status", ["running", "thinking", "tool_calling", "waiting_approval"]);

    await this.auditLog({
      session_id: sessionId,
      actor_type: "system",
      action: "session_killed",
      details: { reason },
      risk_level: "high",
    });
  }

  /**
   * Write to the audit log.
   */
  async auditLog(entry: AuditEntry): Promise<void> {
    await (this.supabase as any).from("agent_audit_log").insert({
      session_id: entry.session_id || null,
      run_id: entry.run_id || null,
      actor_type: entry.actor_type,
      actor_id: entry.actor_id || null,
      action: entry.action,
      target_type: entry.target_type || null,
      target_id: entry.target_id || null,
      details: entry.details,
      risk_level: entry.risk_level || "none",
    });
  }

  /**
   * Record cost for a session and update monthly totals.
   */
  async recordCost(params: {
    session_id: string;
    run_id: string;
    cost_type: "llm" | "tool" | "composio" | "storage";
    amount_usd: number;
    provider?: string;
    model?: string;
    tokens_input?: number;
    tokens_output?: number;
  }): Promise<void> {
    // Insert cost record
    await (this.supabase as any).from("agent_costs").insert({
      session_id: params.session_id,
      run_id: params.run_id,
      cost_type: params.cost_type,
      provider: params.provider,
      model: params.model,
      amount_usd: params.amount_usd,
      tokens_input: params.tokens_input,
      tokens_output: params.tokens_output,
    });

    // Update session budget_spent
    await (this.supabase as any).rpc("increment_session_budget", {
      p_session_id: params.session_id,
      p_amount: params.amount_usd,
    });

    // Upsert monthly cost tracking
    const yearMonth = new Date().toISOString().slice(0, 7);
    await (this.supabase as any).rpc("upsert_monthly_cost", {
      p_year_month: yearMonth,
      p_amount: params.amount_usd,
      p_cost_type: params.cost_type,
    });
  }
}

// Singleton
let _guardian: Guardian | null = null;

export function getGuardian(): Guardian {
  if (!_guardian) {
    _guardian = new Guardian();
  }
  return _guardian;
}
