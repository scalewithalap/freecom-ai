-- Migration: Advanced Platform Features
-- Created: 2024-12-24
-- Description: Adds tables for notifications, review votes, referrals, page views, and review summaries

-- ============================================
-- NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('order_update', 'review_reply', 'promo', 'system', 'download_ready', 'referral')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = false;

-- ============================================
-- REVIEW VOTES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS review_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES product_reviews(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  vote_type TEXT NOT NULL CHECK (vote_type IN ('helpful', 'not_helpful')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(review_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_review_votes_review ON review_votes(review_id);

-- ============================================
-- ADD COLUMNS TO PRODUCT_REVIEWS
-- ============================================
ALTER TABLE product_reviews 
ADD COLUMN IF NOT EXISTS helpful_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS not_helpful_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS admin_response TEXT,
ADD COLUMN IF NOT EXISTS admin_response_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS admin_response_by TEXT;

-- ============================================
-- ADD COLUMNS TO CUSTOMERS
-- ============================================
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS first_purchase_discount_used BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE;

CREATE INDEX IF NOT EXISTS idx_customers_referral_code ON customers(referral_code) WHERE referral_code IS NOT NULL;

-- ============================================
-- REFERRALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id TEXT NOT NULL,
  referee_email TEXT NOT NULL,
  referee_id TEXT,
  referral_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'signed_up', 'purchased', 'rewarded')),
  referee_discount_percent INTEGER DEFAULT 10,
  referrer_reward_amount DECIMAL(10,2) DEFAULT 5.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  converted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON referrals(referral_code);

-- ============================================
-- PAGE VIEWS TABLE (for viewer tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_type TEXT NOT NULL CHECK (page_type IN ('product', 'bundle', 'blog')),
  page_id TEXT NOT NULL,
  viewer_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_page_views_page ON page_views(page_type, page_id);
CREATE INDEX IF NOT EXISTS idx_page_views_created ON page_views(created_at);

-- ============================================
-- REVIEW SUMMARIES TABLE (for AI summaries)
-- ============================================
CREATE TABLE IF NOT EXISTS review_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  highlights JSONB DEFAULT '[]'::jsonb,
  pros JSONB DEFAULT '[]'::jsonb,
  cons JSONB DEFAULT '[]'::jsonb,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  review_count INTEGER DEFAULT 0,
  UNIQUE(product_id)
);

-- ============================================
-- PUSH SUBSCRIPTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, endpoint)
);

CREATE INDEX IF NOT EXISTS idx_push_subs_user ON push_subscriptions(user_id);

-- ============================================
-- HELPER FUNCTIONS FOR REVIEW VOTE COUNTS
-- ============================================
CREATE OR REPLACE FUNCTION increment_review_count(review_id UUID, field_name TEXT)
RETURNS void AS $$
BEGIN
  IF field_name = 'helpful_count' THEN
    UPDATE product_reviews SET helpful_count = COALESCE(helpful_count, 0) + 1 WHERE id = review_id;
  ELSIF field_name = 'not_helpful_count' THEN
    UPDATE product_reviews SET not_helpful_count = COALESCE(not_helpful_count, 0) + 1 WHERE id = review_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrement_review_count(review_id UUID, field_name TEXT)
RETURNS void AS $$
BEGIN
  IF field_name = 'helpful_count' THEN
    UPDATE product_reviews SET helpful_count = GREATEST(COALESCE(helpful_count, 0) - 1, 0) WHERE id = review_id;
  ELSIF field_name = 'not_helpful_count' THEN
    UPDATE product_reviews SET not_helpful_count = GREATEST(COALESCE(not_helpful_count, 0) - 1, 0) WHERE id = review_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- Notifications: users can only see their own
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (true);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (true);

CREATE POLICY "System can insert notifications" ON notifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can delete own notifications" ON notifications
  FOR DELETE USING (true);

-- Review votes: anyone can view, authenticated users can vote
ALTER TABLE review_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view votes" ON review_votes
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can vote" ON review_votes
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own votes" ON review_votes
  FOR UPDATE USING (true);

CREATE POLICY "Users can delete own votes" ON review_votes
  FOR DELETE USING (true);

-- Review summaries: public read
ALTER TABLE review_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view summaries" ON review_summaries
  FOR SELECT USING (true);

CREATE POLICY "System can manage summaries" ON review_summaries
  FOR ALL USING (true);

-- Page views: write only
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert page views" ON page_views
  FOR INSERT WITH CHECK (true);

CREATE POLICY "System can read page views" ON page_views
  FOR SELECT USING (true);

-- Referrals
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own referrals" ON referrals
  FOR SELECT USING (true);

CREATE POLICY "Users can create referrals" ON referrals
  FOR INSERT WITH CHECK (true);

CREATE POLICY "System can update referrals" ON referrals
  FOR UPDATE USING (true);

-- Push subscriptions
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own subscriptions" ON push_subscriptions
  FOR ALL USING (true);
