import { z } from "zod";

// ============================================================================
// SESSION MODES
// ============================================================================

/**
 * HITL mode for agent sessions.
 * - autonomous: Agent executes everything independently, no approval pauses.
 * - supervised: Agent pauses before state-modifying actions for human review.
 */
export type SessionMode = "autonomous" | "supervised";

// ============================================================================
// SESSION & RUN STATUSES
// ============================================================================

export type SessionStatus =
  | "pending"
  | "planning"
  | "running"
  | "paused"
  | "waiting_approval"
  | "completed"
  | "failed"
  | "cancelled";

export type RunStatus =
  | "queued"
  | "running"
  | "thinking"
  | "tool_calling"
  | "waiting_approval"
  | "completed"
  | "failed"
  | "cancelled";

export type SessionPriority = "low" | "normal" | "high" | "critical";

// ============================================================================
// MODEL TIERS
// ============================================================================

export const MODEL_TIERS = {
  fast: "google/gemini-2.5-flash",
  balanced: "anthropic/claude-sonnet-4",
  frontier: "anthropic/claude-opus-4",
  creative: "openai/gpt-4o",
} as const;

export type ModelTier = keyof typeof MODEL_TIERS;

// ============================================================================
// AGENT TYPES
// ============================================================================

export type AgentType =
  | "orchestrator"
  | "content"
  | "seo"
  | "analytics"
  | "marketing"
  | "product"
  | "customer"
  | "creative"
  | "pricing"
  | "research"
  | "competitive"
  | "strategy";

// ============================================================================
// CORE INTERFACES
// ============================================================================

export interface AgentSession {
  id: string;
  title: string;
  description?: string;
  goal: string;
  mode: SessionMode;
  status: SessionStatus;
  priority: SessionPriority;
  created_by: string; // clerk_id
  assigned_agent_type?: AgentType;
  config: Record<string, unknown>;
  budget_limit_usd?: number;
  budget_spent_usd: number;
  result?: Record<string, unknown>;
  deliverables: Deliverable[];
  metadata: Record<string, unknown>;
  is_recurring: boolean;
  cron_expression?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AgentRun {
  id: string;
  session_id: string;
  parent_run_id?: string;
  trigger_run_id?: string;
  agent_type: AgentType;
  agent_role?: string;
  status: RunStatus;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
  reasoning_trace: ReasoningStep[];
  tools_used: string[];
  model_used?: string;
  tokens_input: number;
  tokens_output: number;
  cost_usd: number;
  error_message?: string;
  duration_ms?: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface ReasoningStep {
  thought: string;
  action?: string;
  observation?: string;
  timestamp: string;
}

export interface Deliverable {
  type: "report" | "content" | "data" | "file" | "draft";
  title: string;
  content: string;
  created_at: string;
}

// ============================================================================
// TOOL SYSTEM
// ============================================================================

export interface ToolDefinition {
  name: string;
  display_name: string;
  description: string;
  category: "internal" | "composio" | "zernio" | "custom";
  input_schema: z.ZodType;
  is_state_modifying: boolean; // triggers pause in supervised mode
  requires_connection: boolean;
  connection_provider?: "composio" | "zernio";
}

export interface ToolCall {
  tool_name: string;
  arguments: Record<string, unknown>;
  result?: unknown;
  error?: string;
  cost_usd?: number;
  duration_ms?: number;
}

// ============================================================================
// APPROVAL SYSTEM (Supervised Mode only)
// ============================================================================

export type ApprovalType =
  | "data_write"
  | "content_publish"
  | "email_send"
  | "social_post"
  | "external_api"
  | "financial"
  | "bulk_operation";

export interface ApprovalRequest {
  id: string;
  session_id: string;
  run_id: string;
  approval_type: ApprovalType;
  title: string;
  description: string;
  proposed_action: {
    tool: string;
    input: Record<string, unknown>;
    expected_outcome: string;
    reasoning: string;
  };
  impact_summary?: string;
  status: "pending" | "approved" | "rejected" | "expired" | "modified";
  reviewed_by?: string;
  review_notes?: string;
  modified_action?: Record<string, unknown>;
  trigger_waitpoint_id?: string;
  expires_at: string;
  notification_sent: boolean;
  reviewed_at?: string;
  created_at: string;
}

// ============================================================================
// AGENT SETTINGS (Singleton)
// ============================================================================

export interface AgentSettings {
  id: string;
  monthly_budget_cap_usd: number;
  default_session_budget_usd: number;
  per_action_cost_limit_usd: number;
  max_concurrent_sessions: number;
  max_iterations_per_run: number;
  default_model_tier: ModelTier;
  default_session_mode: SessionMode;
  notification_on_completion: boolean;
  notification_on_approval_needed: boolean;
  notification_on_failure: boolean;
  notification_on_budget_warning: boolean;
  budget_warning_threshold_pct: number;
  composio_connected_apps: string[];
  zernio_connected_profiles: string[];
  updated_by?: string;
  updated_at: string;
  created_at: string;
}

// ============================================================================
// COST TRACKING
// ============================================================================

export type CostType = "llm" | "tool" | "composio" | "storage";

export interface AgentCost {
  id: string;
  session_id: string;
  run_id: string;
  cost_type: CostType;
  provider?: string;
  model?: string;
  amount_usd: number;
  tokens_input?: number;
  tokens_output?: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

// ============================================================================
// MEMORY SYSTEM
// ============================================================================

export type MemoryType = "short_term" | "long_term" | "episodic" | "semantic";

export interface AgentMemory {
  id: string;
  session_id: string;
  memory_type: MemoryType;
  namespace: string;
  key: string;
  value: unknown;
  importance: number;
  access_count: number;
  last_accessed_at?: string;
  expires_at?: string;
  created_at: string;
}

// ============================================================================
// AUDIT LOG
// ============================================================================

export type ActorType = "agent" | "team_member" | "system" | "guardian";
export type RiskLevel = "none" | "low" | "medium" | "high" | "critical";

export interface AuditEntry {
  session_id?: string;
  run_id?: string;
  actor_type: ActorType;
  actor_id?: string;
  action: string;
  target_type?: string;
  target_id?: string;
  details: Record<string, unknown>;
  risk_level?: RiskLevel;
}

// ============================================================================
// NOTIFICATION EVENTS
// ============================================================================

export type AgentEventType =
  | "session_completed"
  | "session_failed"
  | "approval_needed"
  | "budget_warning"
  | "budget_exceeded"
  | "anomaly_detected";

export interface AgentEvent {
  type: AgentEventType;
  session_id?: string;
  title: string;
  body: string;
  url: string;
  data?: Record<string, unknown>;
}

// ============================================================================
// RBAC PERMISSIONS
// ============================================================================

export const AGENT_PERMISSIONS = [
  "agents.view",
  "agents.create",
  "agents.approve",
  "agents.manage",
  "agents.settings",
] as const;

export type AgentPermission = (typeof AGENT_PERMISSIONS)[number];

// ============================================================================
// OPENROUTER TYPES
// ============================================================================

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: OpenRouterToolCall[];
  tool_call_id?: string;
}

export interface OpenRouterToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface OpenRouterResponse {
  id: string;
  choices: {
    message: OpenRouterMessage;
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// ============================================================================
// ZERNIO TYPES
// ============================================================================

export type ZernioPlatform =
  | "twitter"
  | "instagram"
  | "facebook"
  | "linkedin"
  | "tiktok"
  | "youtube"
  | "pinterest"
  | "reddit"
  | "bluesky"
  | "threads"
  | "googlebusiness"
  | "telegram"
  | "snapchat"
  | "whatsapp"
  | "discord";
