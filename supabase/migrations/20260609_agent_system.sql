-- ============================================================================
-- AGENT SYSTEM MIGRATION
-- Autonomous eCommerce Agent Platform
-- ============================================================================

-- ============================================================================
-- TEAM ROLES: Add agent-specific permissions
-- ============================================================================

-- Add agent permissions to existing admin_roles system
-- New permissions: agents.view, agents.create, agents.approve, agents.manage, agents.settings

-- Update existing seed roles with agent permissions
UPDATE admin_roles SET permissions = permissions || '["agents.view", "agents.create", "agents.approve", "agents.manage", "agents.settings"]'::jsonb
WHERE name = 'Super Admin';

-- Add new agent-focused roles
INSERT INTO admin_roles (name, description, permissions, is_system) VALUES
('Agent Operator', 'Can create and monitor agent sessions, approve actions in supervised mode',
  '["agents.view", "agents.create", "agents.approve"]'::jsonb, TRUE),
('Agent Viewer', 'Can view agent sessions and logs only',
  '["agents.view"]'::jsonb, TRUE)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- AGENT SYSTEM SETTINGS (Singleton)
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  monthly_budget_cap_usd DECIMAL(10,2) DEFAULT 100.00,
  default_session_budget_usd DECIMAL(10,2) DEFAULT 10.00,
  per_action_cost_limit_usd DECIMAL(10,4) DEFAULT 0.50,
  max_concurrent_sessions INTEGER DEFAULT 5,
  max_iterations_per_run INTEGER DEFAULT 50,
  default_model_tier TEXT DEFAULT 'balanced',
  default_session_mode TEXT DEFAULT 'supervised' CHECK (default_session_mode IN ('autonomous', 'supervised')),
  notification_on_completion BOOLEAN DEFAULT true,
  notification_on_approval_needed BOOLEAN DEFAULT true,
  notification_on_failure BOOLEAN DEFAULT true,
  notification_on_budget_warning BOOLEAN DEFAULT true,
  budget_warning_threshold_pct INTEGER DEFAULT 80,
  composio_connected_apps JSONB DEFAULT '[]',
  zernio_connected_profiles JSONB DEFAULT '[]',
  updated_by TEXT,
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Singleton: only one row
INSERT INTO agent_settings DEFAULT VALUES
ON CONFLICT DO NOTHING;

-- ============================================================================
-- AGENT SESSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  goal TEXT NOT NULL,
  mode TEXT DEFAULT 'supervised' CHECK (mode IN ('autonomous', 'supervised')),
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'planning', 'running', 'paused',
    'waiting_approval', 'completed', 'failed', 'cancelled'
  )),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
  created_by TEXT NOT NULL,
  assigned_agent_type TEXT,
  config JSONB DEFAULT '{}',
  budget_limit_usd DECIMAL(10,4),
  budget_spent_usd DECIMAL(10,4) DEFAULT 0,
  result JSONB,
  deliverables JSONB DEFAULT '[]',
  metadata JSONB DEFAULT '{}',
  is_recurring BOOLEAN DEFAULT false,
  cron_expression TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AGENT RUNS (individual execution steps)
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES agent_sessions(id) ON DELETE CASCADE,
  parent_run_id UUID REFERENCES agent_runs(id),
  trigger_run_id TEXT,
  agent_type TEXT NOT NULL,
  agent_role TEXT,
  status TEXT DEFAULT 'queued' CHECK (status IN (
    'queued', 'running', 'thinking', 'tool_calling',
    'waiting_approval', 'completed', 'failed', 'cancelled'
  )),
  input JSONB NOT NULL,
  output JSONB,
  reasoning_trace JSONB DEFAULT '[]',
  tools_used TEXT[] DEFAULT '{}',
  model_used TEXT,
  tokens_input INTEGER DEFAULT 0,
  tokens_output INTEGER DEFAULT 0,
  cost_usd DECIMAL(10,6) DEFAULT 0,
  error_message TEXT,
  duration_ms INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AGENT MEMORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_memory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES agent_sessions(id) ON DELETE CASCADE,
  memory_type TEXT NOT NULL CHECK (memory_type IN (
    'short_term', 'long_term', 'episodic', 'semantic'
  )),
  namespace TEXT DEFAULT 'global',
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  importance DECIMAL(3,2) DEFAULT 0.5,
  access_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AGENT TOOLS REGISTRY
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_tools (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  composio_toolkit TEXT,
  composio_action TEXT,
  input_schema JSONB NOT NULL,
  output_schema JSONB,
  is_state_modifying BOOLEAN DEFAULT false,
  requires_connection BOOLEAN DEFAULT false,
  connection_provider TEXT CHECK (connection_provider IN ('composio', 'zernio')),
  is_enabled BOOLEAN DEFAULT true,
  cost_per_use DECIMAL(10,6) DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  avg_latency_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AGENT APPROVALS (Supervised Mode only)
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_approvals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES agent_sessions(id) ON DELETE CASCADE,
  run_id UUID REFERENCES agent_runs(id) ON DELETE CASCADE,
  approval_type TEXT NOT NULL CHECK (approval_type IN (
    'data_write', 'content_publish', 'email_send',
    'social_post', 'external_api', 'financial', 'bulk_operation'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  proposed_action JSONB NOT NULL,
  impact_summary TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'approved', 'rejected', 'expired', 'modified'
  )),
  reviewed_by TEXT,
  review_notes TEXT,
  modified_action JSONB,
  trigger_waitpoint_id TEXT,
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '24 hours'),
  notification_sent BOOLEAN DEFAULT false,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AGENT COSTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_costs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES agent_sessions(id) ON DELETE CASCADE,
  run_id UUID REFERENCES agent_runs(id) ON DELETE CASCADE,
  cost_type TEXT NOT NULL CHECK (cost_type IN ('llm', 'tool', 'composio', 'storage')),
  provider TEXT,
  model TEXT,
  amount_usd DECIMAL(10,6) NOT NULL,
  tokens_input INTEGER,
  tokens_output INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- AGENT AUDIT LOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES agent_sessions(id) ON DELETE SET NULL,
  run_id UUID REFERENCES agent_runs(id) ON DELETE SET NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('agent', 'team_member', 'system', 'guardian')),
  actor_id TEXT,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details JSONB DEFAULT '{}',
  risk_level TEXT CHECK (risk_level IN ('none', 'low', 'medium', 'high', 'critical')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- MONTHLY COST TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS agent_monthly_costs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  year_month TEXT NOT NULL,
  total_cost_usd DECIMAL(10,4) DEFAULT 0,
  llm_cost_usd DECIMAL(10,4) DEFAULT 0,
  composio_cost_usd DECIMAL(10,4) DEFAULT 0,
  sessions_count INTEGER DEFAULT 0,
  runs_count INTEGER DEFAULT 0,
  tools_calls_count INTEGER DEFAULT 0,
  budget_cap_usd DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(year_month)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_agent_sessions_status ON agent_sessions(status);
CREATE INDEX IF NOT EXISTS idx_agent_sessions_created_by ON agent_sessions(created_by);
CREATE INDEX IF NOT EXISTS idx_agent_runs_session ON agent_runs(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_status ON agent_runs(status);
CREATE INDEX IF NOT EXISTS idx_agent_runs_trigger ON agent_runs(trigger_run_id);
CREATE INDEX IF NOT EXISTS idx_agent_memory_session ON agent_memory(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_memory_ns_key ON agent_memory(namespace, key);
CREATE INDEX IF NOT EXISTS idx_agent_costs_session ON agent_costs(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_costs_month ON agent_costs(created_at);
CREATE INDEX IF NOT EXISTS idx_agent_approvals_pending ON agent_approvals(status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_agent_audit_session ON agent_audit_log(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_audit_created ON agent_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_agent_monthly_costs_month ON agent_monthly_costs(year_month);

-- ============================================================================
-- RLS (all tables admin-only via service role)
-- ============================================================================

ALTER TABLE agent_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_monthly_costs ENABLE ROW LEVEL SECURITY;

-- Service role policies (admin-only access)
CREATE POLICY "service_agent_settings" ON agent_settings FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_sessions" ON agent_sessions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_runs" ON agent_runs FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_memory" ON agent_memory FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_tools" ON agent_tools FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_approvals" ON agent_approvals FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_costs" ON agent_costs FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_audit" ON agent_audit_log FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_agent_monthly" ON agent_monthly_costs FOR ALL USING ((SELECT auth.role()) = 'service_role');
