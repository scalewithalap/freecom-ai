-- ============================================
-- EMAIL CAMPAIGNS SCHEMA
-- Advanced Email Marketing Automation
-- Run this SQL in Supabase SQL Editor
-- ============================================

-- ============================================
-- EMAIL CAMPAIGNS TABLE
-- ============================================
-- Core table for managing email campaigns

-- If table already exists, ensure all required columns exist
DO $$ 
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'email_campaigns') THEN
    -- Add all potentially missing columns
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'campaign_type') THEN
      ALTER TABLE email_campaigns ADD COLUMN campaign_type TEXT DEFAULT 'one-time';
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'preview_text') THEN
      ALTER TABLE email_campaigns ADD COLUMN preview_text TEXT;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'html_content') THEN
      ALTER TABLE email_campaigns ADD COLUMN html_content TEXT;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'template_id') THEN
      ALTER TABLE email_campaigns ADD COLUMN template_id TEXT;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'segment_filter') THEN
      ALTER TABLE email_campaigns ADD COLUMN segment_filter JSONB DEFAULT '{}';
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'scheduled_at') THEN
      ALTER TABLE email_campaigns ADD COLUMN scheduled_at TIMESTAMPTZ;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'sent_at') THEN
      ALTER TABLE email_campaigns ADD COLUMN sent_at TIMESTAMPTZ;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'total_recipients') THEN
      ALTER TABLE email_campaigns ADD COLUMN total_recipients INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'sent_count') THEN
      ALTER TABLE email_campaigns ADD COLUMN sent_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'open_count') THEN
      ALTER TABLE email_campaigns ADD COLUMN open_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'click_count') THEN
      ALTER TABLE email_campaigns ADD COLUMN click_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'unsubscribe_count') THEN
      ALTER TABLE email_campaigns ADD COLUMN unsubscribe_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'bounce_count') THEN
      ALTER TABLE email_campaigns ADD COLUMN bounce_count INTEGER DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'created_by') THEN
      ALTER TABLE email_campaigns ADD COLUMN created_by TEXT;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'email_campaigns' AND column_name = 'metadata') THEN
      ALTER TABLE email_campaigns ADD COLUMN metadata JSONB DEFAULT '{}';
    END IF;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS email_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  preview_text TEXT,
  html_content TEXT,
  template_id TEXT, -- Reference to template type: 'newsletter', 'reengagement', 'win-back', etc.
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
  campaign_type TEXT DEFAULT 'one-time' CHECK (campaign_type IN ('one-time', 'ab-test', 'automated')),
  
  -- Segment targeting
  segment_filter JSONB DEFAULT '{}', -- e.g., {"tags": ["vip"], "purchase_history": "any"}
  
  -- Scheduling
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  
  -- Stats (denormalized for quick access)
  total_recipients INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  unsubscribe_count INTEGER DEFAULT 0,
  bounce_count INTEGER DEFAULT 0,
  
  -- Metadata
  created_by TEXT, -- clerk_id of admin
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- EMAIL CAMPAIGN VARIANTS TABLE (A/B Testing)
-- ============================================

CREATE TABLE IF NOT EXISTS email_campaign_variants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES email_campaigns(id) ON DELETE CASCADE,
  variant_name TEXT NOT NULL DEFAULT 'A', -- 'A', 'B', 'C', etc.
  
  -- Variant-specific content
  subject TEXT,
  preview_text TEXT,
  html_content TEXT,
  
  -- A/B allocation
  allocation_percent INTEGER DEFAULT 50 CHECK (allocation_percent >= 0 AND allocation_percent <= 100),
  is_winner BOOLEAN DEFAULT FALSE,
  winner_selected_at TIMESTAMPTZ,
  
  -- Variant stats
  sent_count INTEGER DEFAULT 0,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  unsubscribe_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- EMAIL TRIGGERS TABLE (Automation Workflows)
-- ============================================

CREATE TABLE IF NOT EXISTS email_triggers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  
  -- Trigger configuration
  trigger_type TEXT NOT NULL CHECK (trigger_type IN (
    'inactivity',           -- No purchase in X days
    'win_back',             -- Churned subscriber
    'post_purchase',        -- After purchase
    'cart_abandoned',       -- Abandoned cart
    'subscription_cancelled', -- Subscription cancellation
    'new_subscriber',       -- New email signup
    'birthday',             -- Customer birthday
    'custom'                -- Custom trigger
  )),
  
  -- Trigger conditions
  conditions JSONB DEFAULT '{}', -- e.g., {"days_inactive": 30, "min_order_value": 50}
  
  -- Action configuration
  template_id TEXT,
  email_subject TEXT,
  email_content TEXT,
  delay_hours INTEGER DEFAULT 0, -- Delay before sending
  
  -- Segment filtering
  segment_filter JSONB DEFAULT '{}',
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  last_run_at TIMESTAMPTZ,
  total_sent INTEGER DEFAULT 0,
  
  -- Metadata
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- EMAIL DRIP CAMPAIGNS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS email_drip_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  
  -- Entry trigger
  trigger_type TEXT NOT NULL CHECK (trigger_type IN (
    'new_subscriber',
    'post_purchase',
    'manual',
    'segment_entry',
    'custom'
  )),
  trigger_conditions JSONB DEFAULT '{}',
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Stats
  total_enrolled INTEGER DEFAULT 0,
  total_completed INTEGER DEFAULT 0,
  
  -- Metadata
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- EMAIL DRIP STEPS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS email_drip_steps (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  drip_campaign_id UUID NOT NULL REFERENCES email_drip_campaigns(id) ON DELETE CASCADE,
  
  -- Step configuration
  step_order INTEGER NOT NULL,
  step_name TEXT,
  delay_days INTEGER NOT NULL DEFAULT 1,
  delay_hours INTEGER DEFAULT 0,
  
  -- Email content
  subject TEXT NOT NULL,
  preview_text TEXT,
  template_id TEXT,
  html_content TEXT,
  
  -- Conditions (optional)
  send_conditions JSONB DEFAULT '{}', -- e.g., {"only_if_opened_previous": true}
  
  -- Stats
  sent_count INTEGER DEFAULT 0,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(drip_campaign_id, step_order)
);

-- ============================================
-- EMAIL DRIP ENROLLMENTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS email_drip_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  drip_campaign_id UUID NOT NULL REFERENCES email_drip_campaigns(id) ON DELETE CASCADE,
  
  -- Subscriber info
  email TEXT NOT NULL,
  subscriber_id UUID REFERENCES email_subscribers(id),
  
  -- Progress tracking
  current_step INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'unsubscribed', 'paused', 'bounced')),
  
  -- Scheduling
  next_send_at TIMESTAMPTZ,
  last_sent_at TIMESTAMPTZ,
  
  -- Timestamps
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  paused_at TIMESTAMPTZ,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  
  UNIQUE(drip_campaign_id, email)
);

-- ============================================
-- EXTEND EMAIL_EVENTS TABLE
-- ============================================

-- Add campaign tracking columns to existing email_events table
ALTER TABLE email_events ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES email_campaigns(id);
ALTER TABLE email_events ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES email_campaign_variants(id);
ALTER TABLE email_events ADD COLUMN IF NOT EXISTS drip_campaign_id UUID REFERENCES email_drip_campaigns(id);
ALTER TABLE email_events ADD COLUMN IF NOT EXISTS drip_step_id UUID REFERENCES email_drip_steps(id);
ALTER TABLE email_events ADD COLUMN IF NOT EXISTS trigger_id UUID REFERENCES email_triggers(id);

-- ============================================
-- INDEXES
-- ============================================

-- Campaigns
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON email_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_scheduled ON email_campaigns(scheduled_at) WHERE status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_campaigns_created ON email_campaigns(created_at);

-- Variants
CREATE INDEX IF NOT EXISTS idx_variants_campaign ON email_campaign_variants(campaign_id);

-- Triggers
CREATE INDEX IF NOT EXISTS idx_triggers_type ON email_triggers(trigger_type);
CREATE INDEX IF NOT EXISTS idx_triggers_active ON email_triggers(is_active) WHERE is_active = TRUE;

-- Drip Campaigns
CREATE INDEX IF NOT EXISTS idx_drip_campaigns_active ON email_drip_campaigns(is_active) WHERE is_active = TRUE;

-- Drip Steps
CREATE INDEX IF NOT EXISTS idx_drip_steps_campaign ON email_drip_steps(drip_campaign_id);
CREATE INDEX IF NOT EXISTS idx_drip_steps_order ON email_drip_steps(drip_campaign_id, step_order);

-- Drip Enrollments
CREATE INDEX IF NOT EXISTS idx_drip_enrollments_campaign ON email_drip_enrollments(drip_campaign_id);
CREATE INDEX IF NOT EXISTS idx_drip_enrollments_email ON email_drip_enrollments(email);
CREATE INDEX IF NOT EXISTS idx_drip_enrollments_next_send ON email_drip_enrollments(next_send_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_drip_enrollments_status ON email_drip_enrollments(status);

-- Email Events (campaign tracking)
CREATE INDEX IF NOT EXISTS idx_email_events_campaign ON email_events(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_events_variant ON email_events(variant_id);
CREATE INDEX IF NOT EXISTS idx_email_events_drip ON email_events(drip_campaign_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_campaign_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_drip_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_drip_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_drip_enrollments ENABLE ROW LEVEL SECURITY;

-- Service role policies (accessed via API with service role key)
DROP POLICY IF EXISTS "Service role can manage email_campaigns" ON email_campaigns;
CREATE POLICY "Service role can manage email_campaigns" ON email_campaigns
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage email_campaign_variants" ON email_campaign_variants;
CREATE POLICY "Service role can manage email_campaign_variants" ON email_campaign_variants
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage email_triggers" ON email_triggers;
CREATE POLICY "Service role can manage email_triggers" ON email_triggers
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage email_drip_campaigns" ON email_drip_campaigns;
CREATE POLICY "Service role can manage email_drip_campaigns" ON email_drip_campaigns
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage email_drip_steps" ON email_drip_steps;
CREATE POLICY "Service role can manage email_drip_steps" ON email_drip_steps
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage email_drip_enrollments" ON email_drip_enrollments;
CREATE POLICY "Service role can manage email_drip_enrollments" ON email_drip_enrollments
  FOR ALL USING (true);

-- ============================================
-- UPDATE TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS update_email_campaigns_updated_at ON email_campaigns;
CREATE TRIGGER update_email_campaigns_updated_at
  BEFORE UPDATE ON email_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_campaign_variants_updated_at ON email_campaign_variants;
CREATE TRIGGER update_email_campaign_variants_updated_at
  BEFORE UPDATE ON email_campaign_variants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_triggers_updated_at ON email_triggers;
CREATE TRIGGER update_email_triggers_updated_at
  BEFORE UPDATE ON email_triggers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_drip_campaigns_updated_at ON email_drip_campaigns;
CREATE TRIGGER update_email_drip_campaigns_updated_at
  BEFORE UPDATE ON email_drip_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_drip_steps_updated_at ON email_drip_steps;
CREATE TRIGGER update_email_drip_steps_updated_at
  BEFORE UPDATE ON email_drip_steps
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- HELPER VIEWS
-- ============================================

-- Campaign performance summary view
CREATE OR REPLACE VIEW campaign_performance_view AS
SELECT 
  c.id,
  c.name,
  c.subject,
  c.status,
  c.campaign_type,
  c.scheduled_at,
  c.sent_at,
  c.total_recipients,
  c.sent_count,
  c.open_count,
  c.click_count,
  c.unsubscribe_count,
  CASE WHEN c.sent_count > 0 THEN ROUND((c.open_count::numeric / c.sent_count) * 100, 2) ELSE 0 END as open_rate,
  CASE WHEN c.open_count > 0 THEN ROUND((c.click_count::numeric / c.open_count) * 100, 2) ELSE 0 END as click_rate,
  CASE WHEN c.sent_count > 0 THEN ROUND((c.unsubscribe_count::numeric / c.sent_count) * 100, 2) ELSE 0 END as unsubscribe_rate,
  c.created_at
FROM email_campaigns c
ORDER BY c.created_at DESC;

-- Active drip enrollments view
CREATE OR REPLACE VIEW active_drip_enrollments_view AS
SELECT 
  e.*,
  d.name as drip_campaign_name,
  s.step_name as current_step_name,
  s.subject as current_step_subject
FROM email_drip_enrollments e
JOIN email_drip_campaigns d ON e.drip_campaign_id = d.id
LEFT JOIN email_drip_steps s ON e.drip_campaign_id = s.drip_campaign_id AND e.current_step = s.step_order
WHERE e.status = 'active';
