-- ============================================
-- AFFILIATE SETTINGS MIGRATION
-- Run this in Supabase SQL Editor to add affiliate configuration settings
-- ============================================

-- Insert default affiliate settings into site_settings table
INSERT INTO site_settings (key, value) VALUES 
  ('affiliate_commission_rate', '{"value": 10}'::jsonb),
  ('affiliate_cookie_duration_days', '{"value": 30}'::jsonb),
  ('affiliate_min_payout_threshold', '{"value": 50}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Note: The subscription_plans table already has a paddle_price_id column
-- You just need to update your plans with the actual Paddle price IDs:
--
-- UPDATE subscription_plans 
-- SET paddle_price_id = 'pri_XXXXX' 
-- WHERE slug = 'monthly';
--
-- UPDATE subscription_plans 
-- SET paddle_price_id = 'pri_YYYYY' 
-- WHERE slug = 'yearly';
--
-- Get your price IDs from: https://vendors.paddle.com/products
-- They look like: pri_01abc123def456ghi789jkl0mn
