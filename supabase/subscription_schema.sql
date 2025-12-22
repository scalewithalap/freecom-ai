-- Subscription System Schema for Zero Headache
-- Run this in Supabase SQL Editor

-- ============================================
-- SUBSCRIPTION PLANS TABLE
-- ============================================
-- Stores available subscription plan configurations

CREATE TABLE IF NOT EXISTS subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  billing_interval TEXT NOT NULL CHECK (billing_interval IN ('month', 'year')),
  billing_interval_count INTEGER DEFAULT 1,
  paddle_price_id TEXT UNIQUE,
  discount_percent DECIMAL(5,2) DEFAULT 10.00,
  features JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  is_popular BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SUBSCRIPTIONS TABLE
-- ============================================
-- Tracks active subscriptions per customer

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES subscription_plans(id),
  paddle_subscription_id TEXT UNIQUE,
  paddle_customer_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
    'active',
    'paused',
    'past_due',
    'cancelled',
    'trialing',
    'expired'
  )),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  paused_at TIMESTAMPTZ,
  resumed_at TIMESTAMPTZ,
  failed_payment_count INTEGER DEFAULT 0,
  grace_period_ends_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id)
);

-- ============================================
-- SUBSCRIPTION EVENTS TABLE (Audit Log)
-- ============================================

CREATE TABLE IF NOT EXISTS subscription_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  paddle_event_id TEXT,
  old_status TEXT,
  new_status TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SITE SETTINGS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default subscriber discount setting
INSERT INTO site_settings (key, value) VALUES 
  ('subscriber_discount_percent', '{"value": 10}'::jsonb),
  ('subscriber_discount_stackable', '{"value": true}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============================================
-- ADD SUBSCRIBER EXCLUSIVE FLAG TO PRODUCTS
-- ============================================

ALTER TABLE products ADD COLUMN IF NOT EXISTS is_subscriber_exclusive BOOLEAN DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_products_subscriber_exclusive ON products(is_subscriber_exclusive);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_paddle_id ON subscriptions(paddle_subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscription_events_subscription ON subscription_events(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_events_customer ON subscription_events(customer_id);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_paddle_id ON subscription_plans(paddle_price_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Subscription plans: Public read, admin write
DROP POLICY IF EXISTS "Subscription plans are publicly readable" ON subscription_plans;
CREATE POLICY "Subscription plans are publicly readable" ON subscription_plans
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Service role can manage subscription_plans" ON subscription_plans;
CREATE POLICY "Service role can manage subscription_plans" ON subscription_plans
  FOR ALL USING (true);

-- Subscriptions: Service role only (accessed via API)
DROP POLICY IF EXISTS "Service role can manage subscriptions" ON subscriptions;
CREATE POLICY "Service role can manage subscriptions" ON subscriptions
  FOR ALL USING (true);

-- Subscription events: Service role only
DROP POLICY IF EXISTS "Service role can manage subscription_events" ON subscription_events;
CREATE POLICY "Service role can manage subscription_events" ON subscription_events
  FOR ALL USING (true);

-- Site settings: Public read, admin write
DROP POLICY IF EXISTS "Site settings are publicly readable" ON site_settings;
CREATE POLICY "Site settings are publicly readable" ON site_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service role can manage site_settings" ON site_settings;
CREATE POLICY "Service role can manage site_settings" ON site_settings
  FOR ALL USING (true);

-- ============================================
-- UPDATE TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS update_subscription_plans_updated_at ON subscription_plans;
CREATE TRIGGER update_subscription_plans_updated_at
  BEFORE UPDATE ON subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_site_settings_updated_at ON site_settings;
CREATE TRIGGER update_site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SEED DEFAULT SUBSCRIPTION PLANS
-- ============================================
-- Note: Update paddle_price_id with your actual Paddle price IDs

INSERT INTO subscription_plans (name, slug, description, price, billing_interval, discount_percent, is_popular, features) VALUES
(
  'Monthly Premium',
  'monthly',
  'Access exclusive products and get 10% off all purchases',
  9.99,
  'month',
  10.00,
  FALSE,
  '["Access to subscriber-exclusive products", "10% discount on all purchases", "Priority support", "Early access to new releases"]'::jsonb
),
(
  'Yearly Premium',
  'yearly',
  'Best value - Save 33% with annual billing',
  79.99,
  'year',
  10.00,
  TRUE,
  '["Access to subscriber-exclusive products", "10% discount on all purchases", "Priority support", "Early access to new releases", "Save 33% vs monthly"]'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- HELPER VIEW: Active Subscriptions with Details
-- ============================================

CREATE OR REPLACE VIEW active_subscriptions_view AS
SELECT 
  s.*,
  c.clerk_id,
  c.email as customer_email,
  p.name as plan_name,
  p.price as plan_price,
  p.billing_interval,
  p.discount_percent
FROM subscriptions s
JOIN customers c ON s.customer_id = c.id
LEFT JOIN subscription_plans p ON s.plan_id = p.id
WHERE s.status IN ('active', 'trialing', 'past_due');
