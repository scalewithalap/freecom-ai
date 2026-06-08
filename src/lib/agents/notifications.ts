import type { AgentEvent, AgentEventType } from "./types";

// ============================================================================
// AGENT NOTIFIER — Push notifications for agent events
// Uses existing /api/notifications/push/send endpoint
// ============================================================================

const EVENT_TEMPLATES: Record<
  AgentEventType,
  { title: string; icon: string }
> = {
  session_completed: { title: "Agent Task Complete", icon: "✅" },
  session_failed: { title: "Agent Task Failed", icon: "❌" },
  approval_needed: { title: "Agent Needs Approval", icon: "⚠️" },
  budget_warning: { title: "Agent Budget Warning", icon: "💰" },
  budget_exceeded: { title: "Monthly Budget Reached", icon: "🚫" },
  anomaly_detected: { title: "Unusual Agent Behavior", icon: "🔍" },
};

export class AgentNotifier {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  }

  /**
   * Send push notification to all team members with agents.view permission.
   */
  async notifyTeam(event: AgentEvent): Promise<void> {
    const template = EVENT_TEMPLATES[event.type];
    try {
      await fetch(`${this.baseUrl}/api/notifications/push/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${template.icon} ${event.title || template.title}`,
          body: event.body,
          url: event.url,
          target: "team", // send to all admin/team
          data: event.data,
        }),
      });
    } catch (error) {
      console.error("[AgentNotifier] Failed to send team notification:", error);
    }
  }

  /**
   * Send push notification to a specific team member.
   */
  async notifyMember(clerkId: string, event: AgentEvent): Promise<void> {
    const template = EVENT_TEMPLATES[event.type];
    try {
      await fetch(`${this.baseUrl}/api/notifications/push/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${template.icon} ${event.title || template.title}`,
          body: event.body,
          url: event.url,
          target_clerk_id: clerkId,
          data: event.data,
        }),
      });
    } catch (error) {
      console.error(`[AgentNotifier] Failed to notify ${clerkId}:`, error);
    }
  }

  // ---- Convenience methods ----

  async sessionCompleted(sessionId: string, title: string): Promise<void> {
    await this.notifyTeam({
      type: "session_completed",
      session_id: sessionId,
      title: "Agent Task Complete",
      body: `"${title}" finished successfully`,
      url: `/admin/agents/${sessionId}`,
    });
  }

  async sessionFailed(sessionId: string, title: string, error: string): Promise<void> {
    await this.notifyTeam({
      type: "session_failed",
      session_id: sessionId,
      title: "Agent Task Failed",
      body: `"${title}" encountered an error: ${error}`,
      url: `/admin/agents/${sessionId}`,
    });
  }

  async approvalNeeded(
    sessionId: string,
    agentType: string,
    actionDescription: string
  ): Promise<void> {
    await this.notifyTeam({
      type: "approval_needed",
      session_id: sessionId,
      title: "Agent Needs Approval",
      body: `${agentType} agent wants to: ${actionDescription}`,
      url: `/admin/agents/approvals`,
    });
  }

  async budgetWarning(pct: number): Promise<void> {
    await this.notifyTeam({
      type: "budget_warning",
      title: "Agent Budget Warning",
      body: `${pct}% of monthly agent budget has been used`,
      url: `/admin/agents/costs`,
    });
  }

  async budgetExceeded(capUsd: number): Promise<void> {
    await this.notifyTeam({
      type: "budget_exceeded",
      title: "Monthly Budget Reached",
      body: `All agents paused — monthly cap of $${capUsd} reached`,
      url: `/admin/agents/settings`,
    });
  }
}

// Singleton
let _notifier: AgentNotifier | null = null;

export function getAgentNotifier(): AgentNotifier {
  if (!_notifier) {
    _notifier = new AgentNotifier();
  }
  return _notifier;
}
