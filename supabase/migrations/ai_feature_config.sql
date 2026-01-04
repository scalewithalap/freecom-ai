-- AI Feature Configuration Table
-- Stores credit costs and settings for each AI feature

-- Create the table
CREATE TABLE IF NOT EXISTS ai_feature_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  credits_per_use INTEGER NOT NULL DEFAULT 1,
  min_tier TEXT NOT NULL DEFAULT 'starter',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on feature_key for fast lookups
CREATE INDEX IF NOT EXISTS idx_ai_feature_config_key ON ai_feature_config(feature_key);

-- Enable RLS
ALTER TABLE ai_feature_config ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read (needed for credit checks)
CREATE POLICY "Allow read access to all authenticated users"
  ON ai_feature_config FOR SELECT
  TO authenticated
  USING (true);

-- Only allow admins to update (managed via API with admin check)
-- Note: Updates are done via service role key in admin API

-- Seed initial data from hardcoded constants
INSERT INTO ai_feature_config (feature_key, name, description, credits_per_use, min_tier)
VALUES 
  ('content_studio', 'AI Content Studio', 'Generate marketing copy, social posts, emails, and more', 1, 'starter'),
  ('business_brain', 'Business Brain AI', 'Your personalized AI business advisor', 1, 'pro'),
  ('prompt_library', 'Prompt Library', 'Access curated prompts and create your own', 1, 'starter'),
  ('document_review', 'Contract & Pitch Review', 'AI analysis of contracts, pitch decks, and sales pages', 1, 'pro'),
  ('support_chat', 'AI Support Chat', '24/7 AI-powered customer support', 0, 'free'),
  ('idea_audit', 'Startup Idea Auditor', 'AI-powered startup idea validation with realtime market data', 2, 'starter')
ON CONFLICT (feature_key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  updated_at = NOW();
