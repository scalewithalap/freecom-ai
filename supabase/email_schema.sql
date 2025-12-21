-- ============================================
-- EMAIL MARKETING SCHEMA
-- Run this SQL in Supabase SQL Editor
-- ============================================

-- Email subscribers table
CREATE TABLE IF NOT EXISTS email_subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  source TEXT NOT NULL, -- 'popup', 'footer', 'checkout', 'signup'
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed', 'bounced')),
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  clerk_id TEXT, -- Link to user if logged in
  tags TEXT[] DEFAULT '{}', -- For segmentation
  metadata JSONB DEFAULT '{}'
);

-- Email events tracking
CREATE TABLE IF NOT EXISTS email_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('sent', 'opened', 'clicked', 'unsubscribed', 'bounced')),
  email_type TEXT NOT NULL, -- 'welcome', 'order_confirmation', 'abandoned_cart', 'upsell', etc.
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Abandoned carts for recovery emails
CREATE TABLE IF NOT EXISTS abandoned_carts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT,
  clerk_id TEXT,
  cart_items JSONB NOT NULL,
  total DECIMAL(10,2),
  recovery_emails_sent INTEGER DEFAULT 0,
  recovered BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email sequence tracking (for drip campaigns)
CREATE TABLE IF NOT EXISTS email_sequences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  sequence_name TEXT NOT NULL, -- 'welcome', 'post_purchase', 'winback'
  step INTEGER DEFAULT 0,
  last_sent_at TIMESTAMPTZ,
  completed BOOLEAN DEFAULT false,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_subscribers_email ON email_subscribers(email);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON email_subscribers(status);
CREATE INDEX IF NOT EXISTS idx_subscribers_source ON email_subscribers(source);
CREATE INDEX IF NOT EXISTS idx_email_events_email ON email_events(email);
CREATE INDEX IF NOT EXISTS idx_email_events_type ON email_events(event_type);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_email ON abandoned_carts(email);
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_recovered ON abandoned_carts(recovered);
CREATE INDEX IF NOT EXISTS idx_email_sequences_email ON email_sequences(email);
CREATE INDEX IF NOT EXISTS idx_email_sequences_name ON email_sequences(sequence_name);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE email_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE abandoned_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_sequences ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
DROP POLICY IF EXISTS "Service role can manage email_subscribers" ON email_subscribers;
CREATE POLICY "Service role can manage email_subscribers" ON email_subscribers
  FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage email_events" ON email_events;
CREATE POLICY "Service role can manage email_events" ON email_events
  FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage abandoned_carts" ON abandoned_carts;
CREATE POLICY "Service role can manage abandoned_carts" ON abandoned_carts
  FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role can manage email_sequences" ON email_sequences;
CREATE POLICY "Service role can manage email_sequences" ON email_sequences
  FOR ALL USING (auth.role() = 'service_role');

-- ============================================
-- UPDATE TRIGGERS
-- ============================================

-- Update trigger for abandoned_carts
DROP TRIGGER IF EXISTS update_abandoned_carts_updated_at ON abandoned_carts;
CREATE TRIGGER update_abandoned_carts_updated_at
  BEFORE UPDATE ON abandoned_carts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
