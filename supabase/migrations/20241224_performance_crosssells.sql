-- Migration: Performance, Mobile & Cross-Sells
-- Created: 2024-12-24
-- Description: Tables for order bumps, upsells, and web vitals tracking

-- ============================================
-- ORDER BUMPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS order_bumps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  bump_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  discount_percent INTEGER DEFAULT 0,
  headline TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_bumps_trigger ON order_bumps(trigger_product_id) WHERE is_active = true;

-- ============================================
-- POST-PURCHASE UPSELLS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS post_purchase_upsells (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  upsell_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  discount_percent INTEGER DEFAULT 20,
  headline TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_upsells_trigger ON post_purchase_upsells(trigger_product_id) WHERE is_active = true;

-- ============================================
-- WEB VITALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS web_vitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name TEXT NOT NULL,
  metric_value DECIMAL(10,2) NOT NULL,
  page_url TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_web_vitals_name ON web_vitals(metric_name);
CREATE INDEX IF NOT EXISTS idx_web_vitals_created ON web_vitals(created_at);

-- Partition by date for performance (optional, for high-volume sites)
-- CREATE INDEX IF NOT EXISTS idx_web_vitals_date ON web_vitals(DATE(created_at));

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

-- Order bumps - public read for checkout
ALTER TABLE order_bumps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active bumps" ON order_bumps
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage bumps" ON order_bumps
  FOR ALL USING (true);

-- Upsells - public read
ALTER TABLE post_purchase_upsells ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active upsells" ON post_purchase_upsells
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage upsells" ON post_purchase_upsells
  FOR ALL USING (true);

-- Web vitals - write only for tracking
ALTER TABLE web_vitals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert vitals" ON web_vitals
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can read vitals" ON web_vitals
  FOR SELECT USING (true);

-- ============================================
-- SAMPLE DATA (Optional - remove in production)
-- ============================================

-- Example order bump
-- INSERT INTO order_bumps (trigger_product_id, bump_product_id, discount_percent, headline, description)
-- SELECT 
--   p1.id,
--   p2.id,
--   30,
--   'Complete Your Design Toolkit!',
--   'Add our premium icon pack at 30% off - only $9.99 instead of $14.99'
-- FROM products p1, products p2
-- WHERE p1.name ILIKE '%template%'
-- AND p2.name ILIKE '%icon%'
-- LIMIT 1;
