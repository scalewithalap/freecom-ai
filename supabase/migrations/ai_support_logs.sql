-- AI Customer Success Concierge - Database Extension
-- Run this in Supabase SQL Editor

-- Log AI support interactions for analytics and improvement
CREATE TABLE IF NOT EXISTS ai_support_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  conversation_id UUID REFERENCES support_conversations(id) ON DELETE SET NULL,
  user_message TEXT NOT NULL,
  ai_response TEXT NOT NULL,
  ai_confidence DECIMAL(3,2),
  needs_human_handoff BOOLEAN DEFAULT FALSE,
  latency_ms INTEGER,
  feedback_helpful BOOLEAN,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for analytics queries
CREATE INDEX IF NOT EXISTS idx_ai_support_logs_customer ON ai_support_logs(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_support_logs_created ON ai_support_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_support_logs_handoff ON ai_support_logs(needs_human_handoff);

-- Enable RLS
ALTER TABLE ai_support_logs ENABLE ROW LEVEL SECURITY;

-- Customers can read their own logs
DROP POLICY IF EXISTS "Customers can read own AI support logs" ON ai_support_logs;
CREATE POLICY "Customers can read own AI support logs"
  ON ai_support_logs FOR SELECT
  TO authenticated
  USING (customer_id IN (
    SELECT id FROM customers WHERE clerk_id = (select auth.uid())::text
  ));
