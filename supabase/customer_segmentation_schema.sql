-- ============================================
-- CUSTOMER SEGMENTATION SCHEMA
-- RFM Analysis, CLV Calculation, Segment-Based Pricing
-- Run this SQL in Supabase SQL Editor
-- ============================================

-- ============================================
-- ENHANCE CUSTOMER_SEGMENTS TABLE
-- ============================================

-- Add new columns to existing customer_segments table if they don't exist
DO $$ 
BEGIN
  -- RFM Scores (1-5 scale, 5 being best)
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'recency_score') THEN
    ALTER TABLE customer_segments ADD COLUMN recency_score INTEGER DEFAULT 0 CHECK (recency_score >= 0 AND recency_score <= 5);
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'frequency_score') THEN
    ALTER TABLE customer_segments ADD COLUMN frequency_score INTEGER DEFAULT 0 CHECK (frequency_score >= 0 AND frequency_score <= 5);
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'monetary_score') THEN
    ALTER TABLE customer_segments ADD COLUMN monetary_score INTEGER DEFAULT 0 CHECK (monetary_score >= 0 AND monetary_score <= 5);
  END IF;
  
  -- Composite RFM segment name
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'rfm_segment') THEN
    ALTER TABLE customer_segments ADD COLUMN rfm_segment TEXT DEFAULT 'new';
  END IF;
  
  -- Customer Lifetime Value
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'clv_score') THEN
    ALTER TABLE customer_segments ADD COLUMN clv_score DECIMAL(10,2) DEFAULT 0;
  END IF;
  
  -- Segment tier for easy filtering
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'segment_tier') THEN
    ALTER TABLE customer_segments ADD COLUMN segment_tier TEXT DEFAULT 'new' CHECK (segment_tier IN ('vip', 'champion', 'loyal', 'potential', 'new', 'at_risk', 'dormant', 'lost'));
  END IF;
  
  -- Additional analytics fields
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'avg_order_value') THEN
    ALTER TABLE customer_segments ADD COLUMN avg_order_value DECIMAL(10,2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'days_since_last_purchase') THEN
    ALTER TABLE customer_segments ADD COLUMN days_since_last_purchase INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'purchase_frequency_days') THEN
    ALTER TABLE customer_segments ADD COLUMN purchase_frequency_days INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'total_orders') THEN
    ALTER TABLE customer_segments ADD COLUMN total_orders INTEGER DEFAULT 0;
  END IF;

  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'customer_email') THEN
    ALTER TABLE customer_segments ADD COLUMN customer_email TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'customer_segments' AND column_name = 'last_calculated_at') THEN
    ALTER TABLE customer_segments ADD COLUMN last_calculated_at TIMESTAMPTZ;
  END IF;
END $$;

-- ============================================
-- SEGMENT DEFINITIONS TABLE
-- Custom segment rules for auto-tagging
-- ============================================

CREATE TABLE IF NOT EXISTS segment_definitions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  
  -- Visual customization
  color TEXT DEFAULT '#6366f1', -- Tailwind indigo-500
  icon TEXT DEFAULT 'users',
  
  -- Segment rules (JSONB for flexibility)
  -- Example: {"min_ltv": 500, "min_orders": 3, "max_days_since_purchase": 90}
  conditions JSONB DEFAULT '{}',
  
  -- Associated tags to apply
  auto_tags TEXT[] DEFAULT '{}',
  
  -- Priority for overlapping segments (higher = more priority)
  priority INTEGER DEFAULT 0,
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  is_system BOOLEAN DEFAULT FALSE, -- System segments can't be deleted
  
  -- Metadata
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SEGMENT DISCOUNTS TABLE
-- Segment-based automatic pricing
-- ============================================

CREATE TABLE IF NOT EXISTS segment_discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Target segment (can be tier or specific definition)
  segment_tier TEXT, -- 'vip', 'champion', 'loyal', etc.
  segment_definition_id UUID REFERENCES segment_definitions(id) ON DELETE CASCADE,
  
  -- Discount configuration
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  
  -- Restrictions
  min_order_amount DECIMAL(10,2) DEFAULT 0,
  max_discount_amount DECIMAL(10,2), -- Cap for percentage discounts
  max_uses_per_customer INTEGER, -- null = unlimited
  
  -- Validity
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Application settings
  auto_apply BOOLEAN DEFAULT TRUE, -- Automatically apply at checkout
  stackable BOOLEAN DEFAULT FALSE, -- Can stack with coupon codes
  
  -- Usage tracking
  times_used INTEGER DEFAULT 0,
  total_discount_given DECIMAL(10,2) DEFAULT 0,
  
  -- Metadata
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure at least one target is specified
  CONSTRAINT segment_target_required CHECK (segment_tier IS NOT NULL OR segment_definition_id IS NOT NULL)
);

-- ============================================
-- SEGMENT DISCOUNT USAGE TABLE
-- Track segment discount usage per customer
-- ============================================

CREATE TABLE IF NOT EXISTS segment_discount_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  segment_discount_id UUID NOT NULL REFERENCES segment_discounts(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  discount_amount DECIMAL(10,2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

-- Customer segments indexes
CREATE INDEX IF NOT EXISTS idx_segments_rfm ON customer_segments(recency_score, frequency_score, monetary_score);
CREATE INDEX IF NOT EXISTS idx_segments_tier ON customer_segments(segment_tier);
CREATE INDEX IF NOT EXISTS idx_segments_clv ON customer_segments(clv_score DESC);
CREATE INDEX IF NOT EXISTS idx_segments_rfm_segment ON customer_segments(rfm_segment);
CREATE INDEX IF NOT EXISTS idx_segments_days_since ON customer_segments(days_since_last_purchase);

-- Segment definitions indexes
CREATE INDEX IF NOT EXISTS idx_segment_defs_active ON segment_definitions(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_segment_defs_priority ON segment_definitions(priority DESC);

-- Segment discounts indexes
CREATE INDEX IF NOT EXISTS idx_segment_discounts_tier ON segment_discounts(segment_tier);
CREATE INDEX IF NOT EXISTS idx_segment_discounts_active ON segment_discounts(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_segment_discounts_valid ON segment_discounts(starts_at, expires_at);

-- Usage tracking indexes
CREATE INDEX IF NOT EXISTS idx_segment_usage_customer ON segment_discount_usage(customer_id);
CREATE INDEX IF NOT EXISTS idx_segment_usage_discount ON segment_discount_usage(segment_discount_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE segment_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE segment_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE segment_discount_usage ENABLE ROW LEVEL SECURITY;

-- Service role policies
DROP POLICY IF EXISTS "Service role can manage segment_definitions" ON segment_definitions;
CREATE POLICY "Service role can manage segment_definitions" ON segment_definitions
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage segment_discounts" ON segment_discounts;
CREATE POLICY "Service role can manage segment_discounts" ON segment_discounts
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage segment_discount_usage" ON segment_discount_usage;
CREATE POLICY "Service role can manage segment_discount_usage" ON segment_discount_usage
  FOR ALL USING (true);

-- ============================================
-- UPDATE TRIGGERS
-- ============================================

-- Create update_updated_at_column function if not exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_segment_definitions_updated_at ON segment_definitions;
CREATE TRIGGER update_segment_definitions_updated_at
  BEFORE UPDATE ON segment_definitions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_segment_discounts_updated_at ON segment_discounts;
CREATE TRIGGER update_segment_discounts_updated_at
  BEFORE UPDATE ON segment_discounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SEED DEFAULT SEGMENT DEFINITIONS
-- ============================================

INSERT INTO segment_definitions (name, description, color, conditions, auto_tags, priority, is_system) VALUES
  ('Champions', 'Best customers - high value, frequent, recent buyers', '#22c55e', 
   '{"min_recency_score": 4, "min_frequency_score": 4, "min_monetary_score": 4}',
   ARRAY['champion', 'vip'], 100, TRUE),
  
  ('Loyal Customers', 'Regular customers with consistent purchasing', '#3b82f6',
   '{"min_frequency_score": 4, "min_monetary_score": 3}',
   ARRAY['loyal'], 90, TRUE),
  
  ('Potential Loyalists', 'Recent customers with good potential', '#8b5cf6',
   '{"min_recency_score": 4, "min_frequency_score": 2, "min_monetary_score": 2}',
   ARRAY['potential'], 80, TRUE),
  
  ('New Customers', 'First-time buyers within last 30 days', '#06b6d4',
   '{"max_orders": 1, "max_days_since_purchase": 30}',
   ARRAY['new'], 70, TRUE),
  
  ('At Risk', 'Previously good customers showing declining activity', '#f59e0b',
   '{"min_frequency_score": 2, "min_days_since_purchase": 60, "max_days_since_purchase": 120}',
   ARRAY['at-risk'], 60, TRUE),
  
  ('Dormant', 'No activity for extended period, may be recoverable', '#ef4444',
   '{"min_days_since_purchase": 120, "max_days_since_purchase": 180}',
   ARRAY['dormant'], 50, TRUE),
  
  ('Lost', 'No activity for very long period', '#6b7280',
   '{"min_days_since_purchase": 180}',
   ARRAY['lost', 'churned'], 40, TRUE),
   
  ('High Spenders', 'Top spending customers regardless of recency', '#a855f7',
   '{"min_ltv": 500}',
   ARRAY['high-spender'], 95, TRUE)

ON CONFLICT (name) DO NOTHING;

-- ============================================
-- HELPER VIEW: Customer Segment Summary
-- ============================================

CREATE OR REPLACE VIEW customer_segment_summary AS
SELECT 
  cs.user_id,
  cs.customer_email,
  cs.tags,
  cs.segment_tier,
  cs.rfm_segment,
  cs.recency_score,
  cs.frequency_score,
  cs.monetary_score,
  cs.lifetime_value,
  cs.clv_score,
  cs.avg_order_value,
  cs.total_orders AS order_count,
  cs.days_since_last_purchase,
  cs.purchase_frequency_days,
  cs.first_purchase_at,
  cs.last_purchase_at,
  cs.last_calculated_at,
  cs.created_at,
  cs.updated_at
FROM customer_segments cs
ORDER BY cs.lifetime_value DESC;

-- ============================================
-- HELPER VIEW: Segment Tier Distribution
-- ============================================

CREATE OR REPLACE VIEW segment_tier_distribution AS
SELECT 
  segment_tier,
  COUNT(*) as customer_count,
  ROUND(AVG(lifetime_value)::numeric, 2) as avg_ltv,
  ROUND(AVG(clv_score)::numeric, 2) as avg_clv,
  ROUND(AVG(recency_score)::numeric, 1) as avg_recency,
  ROUND(AVG(frequency_score)::numeric, 1) as avg_frequency,
  ROUND(AVG(monetary_score)::numeric, 1) as avg_monetary,
  SUM(lifetime_value) as total_revenue
FROM customer_segments
GROUP BY segment_tier
ORDER BY total_revenue DESC;
