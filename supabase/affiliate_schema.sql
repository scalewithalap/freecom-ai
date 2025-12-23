-- ============================================
-- AFFILIATE PROGRAM SCHEMA
-- Run this SQL in Supabase SQL Editor
-- ============================================

-- ============================================
-- AFFILIATES TABLE
-- ============================================
-- Stores affiliate accounts and their settings

CREATE TABLE IF NOT EXISTS affiliates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  
  -- Unique referral code (8 characters, alphanumeric)
  referral_code TEXT UNIQUE NOT NULL,
  
  -- Commission settings
  commission_rate DECIMAL(5,2) DEFAULT 10.00, -- Percentage (e.g., 10.00 = 10%)
  
  -- Status: pending (awaiting approval), approved, rejected, suspended
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  
  -- Payout information
  payout_email TEXT,
  payout_method TEXT DEFAULT 'paypal' CHECK (payout_method IN ('paypal', 'bank_transfer', 'other')),
  min_payout_threshold DECIMAL(10,2) DEFAULT 50.00,
  
  -- Aggregated stats (updated on each transaction)
  total_earnings DECIMAL(10,2) DEFAULT 0.00,
  pending_balance DECIMAL(10,2) DEFAULT 0.00,
  paid_out DECIMAL(10,2) DEFAULT 0.00,
  total_clicks INTEGER DEFAULT 0,
  total_conversions INTEGER DEFAULT 0,
  
  -- Application details
  website_url TEXT,
  social_links JSONB DEFAULT '{}',
  application_note TEXT,
  
  -- Metadata
  approved_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AFFILIATE REFERRALS TABLE
-- ============================================
-- Tracks clicks on referral links

CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  
  -- Tracking info
  ip_address TEXT,
  user_agent TEXT,
  landing_page TEXT,
  referrer_url TEXT,
  
  -- Conversion tracking
  converted BOOLEAN DEFAULT FALSE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  conversion_value DECIMAL(10,2),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AFFILIATE COMMISSIONS TABLE
-- ============================================
-- Records commissions earned on each order

CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  
  -- Commission details
  order_total DECIMAL(10,2) NOT NULL,
  commission_rate DECIMAL(5,2) NOT NULL, -- Rate at time of order
  commission_amount DECIMAL(10,2) NOT NULL,
  
  -- Attribution source
  attribution_source TEXT NOT NULL CHECK (attribution_source IN ('referral_link', 'coupon_code')),
  referral_id UUID REFERENCES affiliate_referrals(id) ON DELETE SET NULL,
  coupon_code TEXT,
  
  -- Status workflow: pending -> approved -> paid (or reversed for refunds)
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'reversed')),
  
  -- Timestamps
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  reversed_at TIMESTAMPTZ,
  reversal_reason TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent duplicate commissions per order
  UNIQUE(affiliate_id, order_id)
);

-- ============================================
-- AFFILIATE PAYOUTS TABLE
-- ============================================
-- Tracks payout requests and processing

CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  
  -- Payout details
  amount DECIMAL(10,2) NOT NULL,
  method TEXT NOT NULL,
  payout_email TEXT,
  
  -- Status: pending (requested), processing, completed, failed
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  
  -- Processing info
  reference TEXT, -- Transaction ID / PayPal reference
  notes TEXT,
  processed_by TEXT,
  
  -- Timestamps
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- AFFILIATE COUPONS TABLE
-- ============================================
-- Links discount codes to affiliates for coupon-based attribution

CREATE TABLE IF NOT EXISTS affiliate_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  discount_code_id UUID NOT NULL REFERENCES discount_codes(id) ON DELETE CASCADE,
  
  -- Override commission rate for this specific coupon (optional)
  custom_commission_rate DECIMAL(5,2),
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Each discount code can only be linked to one affiliate
  UNIQUE(discount_code_id)
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_affiliates_clerk_id ON affiliates(clerk_id);
CREATE INDEX IF NOT EXISTS idx_affiliates_referral_code ON affiliates(referral_code);
CREATE INDEX IF NOT EXISTS idx_affiliates_status ON affiliates(status);
CREATE INDEX IF NOT EXISTS idx_affiliates_email ON affiliates(email);

CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_affiliate ON affiliate_referrals(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_code ON affiliate_referrals(referral_code);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_created ON affiliate_referrals(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_converted ON affiliate_referrals(converted);

CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_affiliate ON affiliate_commissions(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_order ON affiliate_commissions(order_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_status ON affiliate_commissions(status);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_created ON affiliate_commissions(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_affiliate_payouts_affiliate ON affiliate_payouts(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_payouts_status ON affiliate_payouts(status);

CREATE INDEX IF NOT EXISTS idx_affiliate_coupons_affiliate ON affiliate_coupons(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_coupons_discount ON affiliate_coupons(discount_code_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_coupons ENABLE ROW LEVEL SECURITY;

-- Service role can manage all tables
DROP POLICY IF EXISTS "Service role can manage affiliates" ON affiliates;
CREATE POLICY "Service role can manage affiliates" ON affiliates
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage affiliate_referrals" ON affiliate_referrals;
CREATE POLICY "Service role can manage affiliate_referrals" ON affiliate_referrals
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage affiliate_commissions" ON affiliate_commissions;
CREATE POLICY "Service role can manage affiliate_commissions" ON affiliate_commissions
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage affiliate_payouts" ON affiliate_payouts;
CREATE POLICY "Service role can manage affiliate_payouts" ON affiliate_payouts
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage affiliate_coupons" ON affiliate_coupons;
CREATE POLICY "Service role can manage affiliate_coupons" ON affiliate_coupons
  FOR ALL USING (true);

-- ============================================
-- UPDATE TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS update_affiliates_updated_at ON affiliates;
CREATE TRIGGER update_affiliates_updated_at
  BEFORE UPDATE ON affiliates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_affiliate_commissions_updated_at ON affiliate_commissions;
CREATE TRIGGER update_affiliate_commissions_updated_at
  BEFORE UPDATE ON affiliate_commissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- HELPER FUNCTION: Generate Referral Code
-- ============================================

CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Exclude confusing chars (0,O,1,I)
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- HELPER VIEW: Affiliate Dashboard Stats
-- ============================================

CREATE OR REPLACE VIEW affiliate_stats_view AS
SELECT 
  a.id,
  a.clerk_id,
  a.name,
  a.email,
  a.referral_code,
  a.status,
  a.commission_rate,
  a.total_earnings,
  a.pending_balance,
  a.paid_out,
  a.total_clicks,
  a.total_conversions,
  CASE WHEN a.total_clicks > 0 
    THEN ROUND((a.total_conversions::DECIMAL / a.total_clicks) * 100, 2)
    ELSE 0 
  END as conversion_rate,
  a.created_at
FROM affiliates a
WHERE a.status = 'approved';

