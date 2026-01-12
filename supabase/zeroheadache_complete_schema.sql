-- ============================================================================
-- Supabase Database - COMPLETE SCHEMA
-- ============================================================================
-- Version: 1.0 (Production-Ready with Security & Performance Optimizations)
-- Generated: 2026-01-02
-- 
-- INSTRUCTIONS:
-- 1. Run this entire file in Supabase SQL Editor
-- 2. This creates ALL tables, indexes, RLS policies, functions, and views
-- 3. After running, update admin_emails table with your admin email addresses
-- 
-- FEATURES INCLUDED:
-- ✅ Core: Customers, Orders, Purchases
-- ✅ Products: Products, Bundles, Reviews
-- ✅ Blog: Posts, Authors, Categories
-- ✅ Email: Subscribers, Campaigns, Drip Sequences, Triggers
-- ✅ Affiliates: Program, Referrals, Commissions, Payouts
-- ✅ Subscriptions: Plans, Active Subscriptions, Events
-- ✅ Support Chat: Conversations, Messages, Attachments
-- ✅ Customer Segmentation: RFM Analysis, CLV, Segment Discounts
-- ✅ Search: Full-text Search, Fuzzy Search (pg_trgm)
-- ✅ Analytics: Product Views, Page Views, Web Vitals
-- ✅ Discounts: Discount Codes, Usage Tracking
-- ✅ Gifting: Gift Purchases, Redemption Workflow
-- ✅ Product Versioning: Version Management, Customer Versions
-- ✅ Reviews Gamification: Review Rewards
-- ✅ Download Rate Limiting: Download Attempts Tracking
-- ✅ Cross-sells/Upsells: Order Bumps, Post-Purchase Upsells
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create extensions schema for pg_trgm (security best practice)
CREATE SCHEMA IF NOT EXISTS extensions;
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;
CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA extensions;

-- ============================================================================
-- SECTION 1: CORE UTILITY FUNCTIONS
-- ============================================================================

-- Updated_at trigger function (with security best practices)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Generate referral code function
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- ============================================================================
-- SECTION 2: CORE TABLES (Customers, Orders, Purchases)
-- ============================================================================

-- Customers table (linked to Clerk users)
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  referral_code TEXT UNIQUE,
  referred_by UUID REFERENCES customers(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin emails whitelist
CREATE TABLE IF NOT EXISTS admin_emails (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin audit logs (tracks all admin actions for compliance)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_email TEXT NOT NULL,
  admin_id TEXT, -- Clerk user ID
  action TEXT NOT NULL, -- e.g., 'update_order', 'create_discount', 'update_product_price'
  target_type TEXT NOT NULL, -- e.g., 'order', 'discount_code', 'product', 'affiliate'
  target_id TEXT, -- UUID or ID of the affected record
  old_value JSONB, -- Previous state (for updates)
  new_value JSONB, -- New state (for creates/updates)
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for audit log queries
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin ON admin_audit_logs(admin_email);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action ON admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target ON admin_audit_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC);

-- RLS for admin_audit_logs (service role only)
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role only for admin_audit_logs" ON admin_audit_logs
  FOR ALL USING ((select auth.role()) = 'service_role');

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  order_id TEXT UNIQUE NOT NULL,
  paddle_transaction_id TEXT,
  total DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2),
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  discount_code TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Webhook events table (for idempotency - prevents duplicate processing)
CREATE TABLE IF NOT EXISTS webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'paddle',
  payload JSONB,
  processed_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'processed' CHECK (status IN ('processed', 'failed', 'skipped')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast event lookup
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_id ON webhook_events(event_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_source ON webhook_events(source);

-- RLS for webhook_events (service role only - no public access)
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

-- Only service role can access webhook_events (used by server-side webhook handlers)
CREATE POLICY "Service role only for webhook_events" ON webhook_events
  FOR ALL USING ((select auth.role()) = 'service_role');

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  download_url TEXT NOT NULL
);

-- Purchases table
CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  downloaded_at TIMESTAMPTZ,
  download_count INTEGER DEFAULT 0,
  download_expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 year'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, product_id)
);

-- ============================================================================
-- SECTION 3: PRODUCTS & BUNDLES
-- ============================================================================

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  short_description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  paddle_price_id TEXT,
  category TEXT NOT NULL CHECK (category IN ('business', 'mindset', 'ai', 'productivity', 'bundle')),
  category_label TEXT,
  format TEXT NOT NULL CHECK (format IN ('ebook', 'notion', 'prompt-pack', 'course', 'templates', 'bundle')),
  format_label TEXT,
  image_url TEXT,
  gallery_images JSONB DEFAULT '[]'::jsonb,
  download_url TEXT,
  featured BOOLEAN DEFAULT FALSE,
  bestseller BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  is_subscriber_exclusive BOOLEAN DEFAULT FALSE,
  specs JSONB DEFAULT '[]'::jsonb,
  features JSONB DEFAULT '[]'::jsonb,
  what_you_get JSONB DEFAULT '[]'::jsonb,
  faq JSONB DEFAULT '[]'::jsonb,
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product formats table
CREATE TABLE IF NOT EXISTS product_formats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'file',
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bundles table
CREATE TABLE IF NOT EXISTS bundles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  short_description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  paddle_price_id TEXT,
  featured BOOLEAN DEFAULT FALSE,
  bestseller BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  is_subscriber_exclusive BOOLEAN DEFAULT FALSE,
  badge_text TEXT,
  badge_color TEXT DEFAULT '#6366f1',
  bonus_content TEXT,
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B')
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bundle products junction table
CREATE TABLE IF NOT EXISTS bundle_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id UUID NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bundle_id, product_id)
);

-- ============================================================================
-- SECTION 4: REVIEWS & RATINGS
-- ============================================================================

-- Product reviews table
CREATE TABLE IF NOT EXISTS product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  user_name VARCHAR(255) NOT NULL,
  user_avatar VARCHAR(500),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  is_verified_purchase BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT true,
  helpful_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Review votes (helpful/not helpful)
CREATE TABLE IF NOT EXISTS review_votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID NOT NULL REFERENCES product_reviews(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  vote_type TEXT NOT NULL CHECK (vote_type IN ('helpful', 'not_helpful')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(review_id, user_id)
);

-- Review rewards (gamification)
CREATE TABLE IF NOT EXISTS review_rewards (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  review_id UUID REFERENCES product_reviews(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL,
  discount_code TEXT UNIQUE NOT NULL,
  discount_percent DECIMAL(5,2) DEFAULT 10.00,
  is_redeemed BOOLEAN DEFAULT FALSE,
  redeemed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 5: BLOG SYSTEM
-- ============================================================================

-- Blog authors
CREATE TABLE IF NOT EXISTS blog_authors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  social_links JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog categories
CREATE TABLE IF NOT EXISTS blog_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#6366f1',
  is_active BOOLEAN DEFAULT TRUE,
  post_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog posts
CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT,
  content TEXT,
  featured_image TEXT,
  category TEXT,
  category_id UUID REFERENCES blog_categories(id),
  author TEXT DEFAULT 'Default Author',
  author_id UUID REFERENCES blog_authors(id),
  tags TEXT[] DEFAULT '{}',
  reading_time_minutes INTEGER DEFAULT 5,
  is_published BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  view_count INTEGER DEFAULT 0,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog newsletter signups
CREATE TABLE IF NOT EXISTS blog_newsletter_signups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  is_subscribed BOOLEAN DEFAULT TRUE,
  unsubscribed_at TIMESTAMPTZ,
  source TEXT DEFAULT 'blog'
);

-- ============================================================================
-- SECTION 6: EMAIL MARKETING SYSTEM
-- ============================================================================

-- Email subscribers
CREATE TABLE IF NOT EXISTS email_subscribers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  source TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed', 'bounced')),
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  unsubscribed_at TIMESTAMPTZ,
  clerk_id TEXT,
  tags TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}'
);

-- Email campaigns
CREATE TABLE IF NOT EXISTS email_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  preview_text TEXT,
  html_content TEXT,
  template_id TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'paused', 'cancelled')),
  campaign_type TEXT DEFAULT 'one-time' CHECK (campaign_type IN ('one-time', 'ab-test', 'automated')),
  segment_filter JSONB DEFAULT '{}',
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  total_recipients INTEGER DEFAULT 0,
  sent_count INTEGER DEFAULT 0,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  unsubscribe_count INTEGER DEFAULT 0,
  bounce_count INTEGER DEFAULT 0,
  created_by TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email campaign variants (A/B testing)
CREATE TABLE IF NOT EXISTS email_campaign_variants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES email_campaigns(id) ON DELETE CASCADE,
  variant_name TEXT NOT NULL DEFAULT 'A',
  subject TEXT,
  preview_text TEXT,
  html_content TEXT,
  allocation_percent INTEGER DEFAULT 50,
  is_winner BOOLEAN DEFAULT FALSE,
  winner_selected_at TIMESTAMPTZ,
  sent_count INTEGER DEFAULT 0,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  unsubscribe_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email triggers (automation)
CREATE TABLE IF NOT EXISTS email_triggers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN (
    'inactivity', 'win_back', 'post_purchase', 'cart_abandoned',
    'subscription_cancelled', 'new_subscriber', 'birthday', 'custom'
  )),
  conditions JSONB DEFAULT '{}',
  template_id TEXT,
  email_subject TEXT,
  email_content TEXT,
  delay_hours INTEGER DEFAULT 0,
  segment_filter JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  last_run_at TIMESTAMPTZ,
  total_sent INTEGER DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email drip campaigns
CREATE TABLE IF NOT EXISTS email_drip_campaigns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN (
    'new_subscriber', 'post_purchase', 'manual', 'segment_entry', 'custom'
  )),
  trigger_conditions JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  total_enrolled INTEGER DEFAULT 0,
  total_completed INTEGER DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email drip steps
CREATE TABLE IF NOT EXISTS email_drip_steps (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  drip_campaign_id UUID NOT NULL REFERENCES email_drip_campaigns(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  step_name TEXT,
  delay_days INTEGER NOT NULL DEFAULT 1,
  delay_hours INTEGER DEFAULT 0,
  subject TEXT NOT NULL,
  preview_text TEXT,
  template_id TEXT,
  html_content TEXT,
  send_conditions JSONB DEFAULT '{}',
  sent_count INTEGER DEFAULT 0,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(drip_campaign_id, step_order)
);

-- Email drip enrollments
CREATE TABLE IF NOT EXISTS email_drip_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  drip_campaign_id UUID NOT NULL REFERENCES email_drip_campaigns(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  subscriber_id UUID REFERENCES email_subscribers(id),
  current_step INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'unsubscribed', 'paused', 'bounced')),
  next_send_at TIMESTAMPTZ,
  last_sent_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  paused_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  UNIQUE(drip_campaign_id, email)
);

-- Email events tracking
CREATE TABLE IF NOT EXISTS email_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('sent', 'opened', 'clicked', 'unsubscribed', 'bounced')),
  email_type TEXT NOT NULL,
  campaign_id UUID REFERENCES email_campaigns(id),
  variant_id UUID REFERENCES email_campaign_variants(id),
  drip_campaign_id UUID REFERENCES email_drip_campaigns(id),
  drip_step_id UUID REFERENCES email_drip_steps(id),
  trigger_id UUID REFERENCES email_triggers(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email sequences
CREATE TABLE IF NOT EXISTS email_sequences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  sequence_name TEXT NOT NULL,
  step INTEGER DEFAULT 0,
  last_sent_at TIMESTAMPTZ,
  completed BOOLEAN DEFAULT false,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- Abandoned carts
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

-- ============================================================================
-- SECTION 7: DISCOUNT CODES SYSTEM
-- ============================================================================

-- Discount codes
CREATE TABLE IF NOT EXISTS discount_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage',
  discount_value DECIMAL(10, 2) NOT NULL DEFAULT 0,
  min_order_amount DECIMAL(10, 2) DEFAULT 0,
  max_discount_amount DECIMAL(10, 2),
  usage_limit INTEGER,
  usage_per_customer INTEGER DEFAULT 1,
  times_used INTEGER DEFAULT 0,
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  first_purchase_only BOOLEAN DEFAULT FALSE,
  specific_products UUID[],
  excluded_products UUID[],
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by VARCHAR(255)
);

-- Discount code usage tracking
CREATE TABLE IF NOT EXISTS discount_code_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  discount_code_id UUID REFERENCES discount_codes(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  discount_amount DECIMAL(10, 2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 8: AFFILIATE PROGRAM
-- ============================================================================

-- Affiliates
CREATE TABLE IF NOT EXISTS affiliates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  referral_code TEXT UNIQUE NOT NULL,
  commission_rate DECIMAL(5,2) DEFAULT 10.00,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  payout_email TEXT,
  payout_method TEXT DEFAULT 'paypal' CHECK (payout_method IN ('paypal', 'bank_transfer', 'other')),
  min_payout_threshold DECIMAL(10,2) DEFAULT 50.00,
  total_earnings DECIMAL(10,2) DEFAULT 0.00,
  pending_balance DECIMAL(10,2) DEFAULT 0.00,
  paid_out DECIMAL(10,2) DEFAULT 0.00,
  total_clicks INTEGER DEFAULT 0,
  total_conversions INTEGER DEFAULT 0,
  website_url TEXT,
  social_links JSONB DEFAULT '{}',
  application_note TEXT,
  approved_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Affiliate referrals
CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  referral_code TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  landing_page TEXT,
  referrer_url TEXT,
  converted BOOLEAN DEFAULT FALSE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  conversion_value DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Affiliate commissions
CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_total DECIMAL(10,2) NOT NULL,
  commission_rate DECIMAL(5,2) NOT NULL,
  commission_amount DECIMAL(10,2) NOT NULL,
  attribution_source TEXT NOT NULL CHECK (attribution_source IN ('referral_link', 'coupon_code')),
  referral_id UUID REFERENCES affiliate_referrals(id) ON DELETE SET NULL,
  coupon_code TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'reversed')),
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  reversed_at TIMESTAMPTZ,
  reversal_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(affiliate_id, order_id)
);

-- Affiliate payouts
CREATE TABLE IF NOT EXISTS affiliate_payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  method TEXT NOT NULL,
  payout_email TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  reference TEXT,
  notes TEXT,
  processed_by TEXT,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Affiliate coupons
CREATE TABLE IF NOT EXISTS affiliate_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  discount_code_id UUID NOT NULL REFERENCES discount_codes(id) ON DELETE CASCADE,
  custom_commission_rate DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(discount_code_id)
);

-- ============================================================================
-- SECTION 9: SUBSCRIPTION SYSTEM
-- ============================================================================

-- Subscription plans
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

-- Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES subscription_plans(id),
  paddle_subscription_id TEXT UNIQUE,
  paddle_customer_id TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
    'active', 'paused', 'past_due', 'cancelled', 'trialing', 'expired'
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

-- Subscription events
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

-- Site settings (for Setup Wizard and Admin Branding Panel)
CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  label TEXT,
  description TEXT,
  is_public BOOLEAN DEFAULT false,
  input_type TEXT DEFAULT 'text',
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for site_settings
CREATE INDEX IF NOT EXISTS idx_site_settings_category ON site_settings(category);
CREATE INDEX IF NOT EXISTS idx_site_settings_key ON site_settings(key);
CREATE INDEX IF NOT EXISTS idx_site_settings_public ON site_settings(is_public) WHERE is_public = true;

-- RLS for site_settings
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Single SELECT policy: public settings for anyone, all settings for service role
CREATE POLICY "site_settings_select_policy"
  ON site_settings FOR SELECT
  USING (
    is_public = true 
    OR (SELECT auth.role()) = 'service_role'
  );

-- Service role only for INSERT/UPDATE/DELETE
CREATE POLICY "site_settings_modify_policy"
  ON site_settings FOR ALL
  USING ((SELECT auth.role()) = 'service_role')
  WITH CHECK ((SELECT auth.role()) = 'service_role');

-- Trigger for site_settings updated_at (with security best practices)
CREATE OR REPLACE FUNCTION update_site_settings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_site_settings_updated_at();

-- Seed site_settings with branding fields
INSERT INTO site_settings (key, value, category, label, description, is_public, input_type, display_order) VALUES
  ('setup_complete', 'false', 'system', 'Setup Complete', 'Whether initial setup has been completed', false, 'boolean', 0),
  ('site_name', NULL, 'identity', 'Site Name', 'The name of your store', true, 'text', 1),
  ('site_tagline', NULL, 'identity', 'Tagline', 'A short slogan for your brand', true, 'text', 2),
  ('site_description', NULL, 'identity', 'Site Description', 'SEO description for your site', true, 'textarea', 3),
  ('legal_name', NULL, 'identity', 'Legal Entity Name', 'Legal business name for copyright', true, 'text', 4),
  ('team_name', NULL, 'identity', 'Team Name', 'Name used in email signatures', true, 'text', 5),
  ('email_support', NULL, 'emails', 'Support Email', 'Email for customer support', false, 'email', 1),
  ('email_sales', NULL, 'emails', 'Sales Email', 'Email for sales inquiries', false, 'email', 2),
  ('email_privacy', NULL, 'emails', 'Privacy Email', 'Email for privacy requests', false, 'email', 3),
  ('email_from_name', NULL, 'emails', 'Email From Name', 'Display name in sent emails', false, 'text', 4),
  ('email_reply_to', NULL, 'emails', 'Reply-To Email', 'Default reply-to address', false, 'email', 5),
  ('admin_emails', NULL, 'emails', 'Admin Emails', 'Comma-separated admin emails', false, 'textarea', 6),
  ('social_facebook', NULL, 'social', 'Facebook', 'Facebook page URL', true, 'url', 1),
  ('social_instagram', NULL, 'social', 'Instagram', 'Instagram profile URL', true, 'url', 2),
  ('social_twitter', NULL, 'social', 'Twitter/X', 'Twitter/X profile URL', true, 'url', 3),
  ('social_linkedin', NULL, 'social', 'LinkedIn', 'LinkedIn company URL', true, 'url', 4),
  ('social_youtube', NULL, 'social', 'YouTube', 'YouTube channel URL', true, 'url', 5),
  ('social_tiktok', NULL, 'social', 'TikTok', 'TikTok profile URL', true, 'url', 6),
  ('social_discord', NULL, 'social', 'Discord', 'Discord server invite URL', true, 'url', 7),
  ('social_threads', NULL, 'social', 'Threads', 'Threads profile URL', true, 'url', 8),
  ('seo_keywords', NULL, 'seo', 'SEO Keywords', 'Comma-separated keywords', true, 'textarea', 1),
  ('seo_author', NULL, 'seo', 'Site Author', 'Default author name', true, 'text', 2),
  ('show_beta_badge', 'false', 'features', 'Show Beta Badge', 'Display beta badge in header', true, 'boolean', 1),
  ('show_newsletter', 'true', 'features', 'Show Newsletter', 'Display newsletter section', true, 'boolean', 2),
  ('primary_color', '#CB0000', 'appearance', 'Primary Color', 'Main brand color (hex)', true, 'color', 1),
  ('logo_url', NULL, 'appearance', 'Logo URL', 'URL to your logo image', true, 'url', 2)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- SECTION 10: SUPPORT CHAT SYSTEM
-- ============================================================================

-- Support conversations
CREATE TABLE IF NOT EXISTS support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  subject TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed', 'pending')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_admin_id TEXT,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Support messages
CREATE TABLE IF NOT EXISTS support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'admin')),
  sender_id TEXT NOT NULL,
  sender_name TEXT,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Support attachments
CREATE TABLE IF NOT EXISTS support_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 11: CUSTOMER SEGMENTATION
-- ============================================================================

-- Customer segments
CREATE TABLE IF NOT EXISTS customer_segments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  customer_email TEXT,
  tags TEXT[] DEFAULT '{}',
  lifetime_value DECIMAL(10,2) DEFAULT 0,
  recency_score INTEGER DEFAULT 0 CHECK (recency_score >= 0 AND recency_score <= 5),
  frequency_score INTEGER DEFAULT 0 CHECK (frequency_score >= 0 AND frequency_score <= 5),
  monetary_score INTEGER DEFAULT 0 CHECK (monetary_score >= 0 AND monetary_score <= 5),
  rfm_segment TEXT DEFAULT 'new',
  clv_score DECIMAL(10,2) DEFAULT 0,
  segment_tier TEXT DEFAULT 'new' CHECK (segment_tier IN ('vip', 'champion', 'loyal', 'potential', 'new', 'at_risk', 'dormant', 'lost')),
  avg_order_value DECIMAL(10,2) DEFAULT 0,
  days_since_last_purchase INTEGER DEFAULT 0,
  purchase_frequency_days INTEGER DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  first_purchase_at TIMESTAMPTZ,
  last_purchase_at TIMESTAMPTZ,
  last_calculated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Segment definitions
CREATE TABLE IF NOT EXISTS segment_definitions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT DEFAULT '#6366f1',
  icon TEXT DEFAULT 'users',
  conditions JSONB DEFAULT '{}',
  auto_tags TEXT[] DEFAULT '{}',
  priority INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  is_system BOOLEAN DEFAULT FALSE,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Segment discounts
CREATE TABLE IF NOT EXISTS segment_discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  segment_tier TEXT,
  segment_definition_id UUID REFERENCES segment_definitions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL DEFAULT 'percentage' CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  min_order_amount DECIMAL(10,2) DEFAULT 0,
  max_discount_amount DECIMAL(10,2),
  max_uses_per_customer INTEGER,
  starts_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  auto_apply BOOLEAN DEFAULT TRUE,
  stackable BOOLEAN DEFAULT FALSE,
  times_used INTEGER DEFAULT 0,
  total_discount_given DECIMAL(10,2) DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT segment_target_required CHECK (segment_tier IS NOT NULL OR segment_definition_id IS NOT NULL)
);

-- Segment discount usage
CREATE TABLE IF NOT EXISTS segment_discount_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  segment_discount_id UUID NOT NULL REFERENCES segment_discounts(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  discount_amount DECIMAL(10,2) NOT NULL,
  used_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 12: ANALYTICS & TRACKING
-- ============================================================================

-- Product views
CREATE TABLE IF NOT EXISTS product_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  product_slug TEXT,
  user_id TEXT,
  session_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CMS content
CREATE TABLE IF NOT EXISTS cms_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('text', 'html', 'json', 'image')),
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Saved items (wishlist)
CREATE TABLE IF NOT EXISTS saved_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, product_id)
);

-- Shareable wishlists
CREATE TABLE IF NOT EXISTS shareable_wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  share_code TEXT UNIQUE NOT NULL,
  name TEXT DEFAULT 'My Wishlist',
  description TEXT,
  product_ids TEXT[] DEFAULT '{}',
  is_public BOOLEAN DEFAULT TRUE,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 13: GIFTING SYSTEM
-- ============================================================================

-- Gift purchases
CREATE TABLE IF NOT EXISTS gift_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  gift_code TEXT UNIQUE NOT NULL,
  gifter_customer_id UUID REFERENCES customers(id),
  recipient_email TEXT NOT NULL,
  recipient_name TEXT,
  sender_name TEXT,
  personal_message TEXT,
  delivery_date DATE,
  is_redeemed BOOLEAN DEFAULT FALSE,
  redeemed_at TIMESTAMPTZ,
  redeemed_by_customer_id UUID REFERENCES customers(id),
  is_sent BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 year'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 14: PRODUCT VERSIONING
-- ============================================================================

-- Product versions
CREATE TABLE IF NOT EXISTS product_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL,
  version_number TEXT NOT NULL,
  release_notes TEXT,
  download_url TEXT NOT NULL,
  file_size_bytes BIGINT,
  is_current BOOLEAN DEFAULT FALSE,
  is_major_update BOOLEAN DEFAULT FALSE,
  released_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(product_id, version_number)
);

-- Customer product versions
CREATE TABLE IF NOT EXISTS customer_product_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  version_id UUID REFERENCES product_versions(id),
  current_version TEXT NOT NULL,
  last_checked_at TIMESTAMPTZ DEFAULT NOW(),
  update_available BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, product_id)
);

-- Download attempts (rate limiting)
CREATE TABLE IF NOT EXISTS download_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN DEFAULT TRUE,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 15: CROSS-SELLS & UPSELLS
-- ============================================================================

-- Search queries
CREATE TABLE IF NOT EXISTS search_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query TEXT NOT NULL,
  results_count INTEGER DEFAULT 0,
  user_id UUID REFERENCES customers(id),
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Search clicks
CREATE TABLE IF NOT EXISTS search_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  search_query_id UUID NOT NULL REFERENCES search_queries(id) ON DELETE CASCADE,
  position INTEGER,
  product_id UUID REFERENCES products(id),
  bundle_id UUID REFERENCES bundles(id),
  clicked_at TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID REFERENCES customers(id)
);

-- User search history
CREATE TABLE IF NOT EXISTS user_search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  query TEXT NOT NULL,
  results_count INTEGER DEFAULT 0,
  clicked_product_id UUID REFERENCES products(id),
  search_type TEXT DEFAULT 'product',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product purchase pairs (for recommendations)
CREATE TABLE IF NOT EXISTS product_purchase_pairs (
  product_a UUID REFERENCES products(id) ON DELETE CASCADE,
  product_b UUID REFERENCES products(id) ON DELETE CASCADE,
  pair_count INTEGER DEFAULT 1,
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (product_a, product_b)
);

-- Order bumps
CREATE TABLE IF NOT EXISTS order_bumps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  bump_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  discount_percent DECIMAL(5,2) DEFAULT 0,
  headline TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  conversion_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(trigger_product_id, bump_product_id)
);

-- Post-purchase upsells
CREATE TABLE IF NOT EXISTS post_purchase_upsells (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  upsell_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  discount_percent DECIMAL(5,2) DEFAULT 0,
  headline TEXT NOT NULL,
  description TEXT,
  time_limit_minutes INTEGER DEFAULT 15,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  conversion_count INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(trigger_product_id, upsell_product_id)
);

-- ============================================================================
-- SECTION 16: INDEXES (Performance Optimized)
-- ============================================================================

-- Core tables
CREATE INDEX IF NOT EXISTS idx_customers_clerk_id ON customers(clerk_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_paddle_transaction ON orders(paddle_transaction_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_purchases_customer_id ON purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_purchases_product_id ON purchases(product_id);
CREATE INDEX IF NOT EXISTS idx_purchases_order_id ON purchases(order_id);

-- Products
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_search ON products USING GIN(search_vector);

-- Bundles
CREATE INDEX IF NOT EXISTS idx_bundles_slug ON bundles(slug);
CREATE INDEX IF NOT EXISTS idx_bundles_active ON bundles(is_active);
CREATE INDEX IF NOT EXISTS idx_bundles_featured ON bundles(featured);
CREATE INDEX IF NOT EXISTS idx_bundles_search ON bundles USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_bundle_products_bundle ON bundle_products(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_products_product_id ON bundle_products(product_id);

-- Reviews
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON product_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON product_reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_review_rewards_customer_id ON review_rewards(customer_id);

-- Blog
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON blog_posts(is_published);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON blog_posts(published_at DESC);

-- Email
CREATE INDEX IF NOT EXISTS idx_subscribers_email ON email_subscribers(email);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON email_subscribers(status);
CREATE INDEX IF NOT EXISTS idx_email_events_email ON email_events(email);
CREATE INDEX IF NOT EXISTS idx_email_events_campaign_id ON email_events(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_events_drip_campaign_id ON email_events(drip_campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_events_drip_step_id ON email_events(drip_step_id);
CREATE INDEX IF NOT EXISTS idx_email_events_trigger_id ON email_events(trigger_id);
CREATE INDEX IF NOT EXISTS idx_email_events_variant_id ON email_events(variant_id);
CREATE INDEX IF NOT EXISTS idx_email_campaign_variants_campaign_id ON email_campaign_variants(campaign_id);
CREATE INDEX IF NOT EXISTS idx_email_drip_enrollments_subscriber_id ON email_drip_enrollments(subscriber_id);

-- Discounts
CREATE INDEX IF NOT EXISTS idx_discount_codes_code ON discount_codes(code);
CREATE INDEX IF NOT EXISTS idx_discount_codes_active ON discount_codes(is_active);
CREATE INDEX IF NOT EXISTS idx_discount_code_usage_order_id ON discount_code_usage(order_id);

-- Affiliates
CREATE INDEX IF NOT EXISTS idx_affiliates_clerk_id ON affiliates(clerk_id);
CREATE INDEX IF NOT EXISTS idx_affiliates_referral_code ON affiliates(referral_code);
CREATE INDEX IF NOT EXISTS idx_affiliates_status ON affiliates(status);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_affiliate ON affiliate_referrals(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_order_id ON affiliate_referrals(order_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_affiliate ON affiliate_commissions(affiliate_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_order_id ON affiliate_commissions(order_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_referral_id ON affiliate_commissions(referral_id);

-- Subscriptions
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_id ON subscriptions(plan_id);
CREATE INDEX IF NOT EXISTS idx_subscription_events_subscription_id ON subscription_events(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_events_customer_id ON subscription_events(customer_id);

-- Support
CREATE INDEX IF NOT EXISTS idx_support_conversations_customer ON support_conversations(customer_id);
CREATE INDEX IF NOT EXISTS idx_support_conversations_status ON support_conversations(status);
CREATE INDEX IF NOT EXISTS idx_support_messages_conversation ON support_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_support_attachments_message_id ON support_attachments(message_id);

-- Segmentation
CREATE INDEX IF NOT EXISTS idx_segments_tier ON customer_segments(segment_tier);
CREATE INDEX IF NOT EXISTS idx_segments_clv ON customer_segments(clv_score DESC);
CREATE INDEX IF NOT EXISTS idx_segment_discounts_segment_definition_id ON segment_discounts(segment_definition_id);
CREATE INDEX IF NOT EXISTS idx_segment_discount_usage_customer_id ON segment_discount_usage(customer_id);
CREATE INDEX IF NOT EXISTS idx_segment_discount_usage_order_id ON segment_discount_usage(order_id);
CREATE INDEX IF NOT EXISTS idx_segment_discount_usage_segment_discount_id ON segment_discount_usage(segment_discount_id);

-- Gifting
CREATE INDEX IF NOT EXISTS idx_gift_purchases_gifter_customer_id ON gift_purchases(gifter_customer_id);
CREATE INDEX IF NOT EXISTS idx_gift_purchases_order_id ON gift_purchases(order_id);
CREATE INDEX IF NOT EXISTS idx_gift_purchases_redeemed_by_customer_id ON gift_purchases(redeemed_by_customer_id);

-- Versioning
CREATE INDEX IF NOT EXISTS idx_customer_product_versions_version_id ON customer_product_versions(version_id);

-- Cross-sells
CREATE INDEX IF NOT EXISTS idx_order_bumps_bump_product_id ON order_bumps(bump_product_id);
CREATE INDEX IF NOT EXISTS idx_order_bumps_trigger_product_id ON order_bumps(trigger_product_id);
CREATE INDEX IF NOT EXISTS idx_post_purchase_upsells_trigger_product_id ON post_purchase_upsells(trigger_product_id);
CREATE INDEX IF NOT EXISTS idx_post_purchase_upsells_upsell_product_id ON post_purchase_upsells(upsell_product_id);

-- Search
CREATE INDEX IF NOT EXISTS idx_search_clicks_product_id ON search_clicks(product_id);
CREATE INDEX IF NOT EXISTS idx_search_clicks_bundle_id ON search_clicks(bundle_id);
CREATE INDEX IF NOT EXISTS idx_search_clicks_user_id ON search_clicks(user_id);
CREATE INDEX IF NOT EXISTS idx_search_queries_user_id ON search_queries(user_id);
CREATE INDEX IF NOT EXISTS idx_product_purchase_pairs_product_b ON product_purchase_pairs(product_b);

-- Saved items
CREATE INDEX IF NOT EXISTS idx_saved_items_customer_id ON saved_items(customer_id);

-- ============================================================================
-- SECTION 17: ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_formats ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_newsletter_signups ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_campaign_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_drip_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_drip_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_drip_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE abandoned_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_code_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE segment_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE segment_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE segment_discount_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE shareable_wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_product_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE download_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_purchase_pairs ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_bumps ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_purchase_upsells ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- CONSOLIDATED RLS POLICIES (Security Hardened with InitPlan pattern)
-- ============================================================================

-- Service role policies (all tables) - Using proper auth.role() check
-- Note: Service role bypasses RLS, but explicit policies prevent linter warnings
CREATE POLICY "service_manage_customers" ON customers FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_admin_emails" ON admin_emails FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_orders" ON orders FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_order_items" ON order_items FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_purchases" ON purchases FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_products" ON products FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_product_formats" ON product_formats FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_bundles" ON bundles FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_bundle_products" ON bundle_products FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_product_reviews" ON product_reviews FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_review_votes" ON review_votes FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_review_rewards" ON review_rewards FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_blog_authors" ON blog_authors FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_blog_categories" ON blog_categories FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_blog_posts" ON blog_posts FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_blog_newsletter" ON blog_newsletter_signups FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_email_subscribers" ON email_subscribers FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_email_campaigns" ON email_campaigns FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_email_variants" ON email_campaign_variants FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_email_triggers" ON email_triggers FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_drip_campaigns" ON email_drip_campaigns FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_drip_steps" ON email_drip_steps FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_drip_enrollments" ON email_drip_enrollments FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_email_events" ON email_events FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_email_sequences" ON email_sequences FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_abandoned_carts" ON abandoned_carts FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_discount_codes" ON discount_codes FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_discount_usage" ON discount_code_usage FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_affiliates" ON affiliates FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_affiliate_referrals" ON affiliate_referrals FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_affiliate_commissions" ON affiliate_commissions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_affiliate_payouts" ON affiliate_payouts FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_affiliate_coupons" ON affiliate_coupons FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_subscription_plans" ON subscription_plans FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_subscriptions" ON subscriptions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_subscription_events" ON subscription_events FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_site_settings" ON site_settings FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_support_conversations" ON support_conversations FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_support_messages" ON support_messages FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_support_attachments" ON support_attachments FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_customer_segments" ON customer_segments FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_segment_definitions" ON segment_definitions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_segment_discounts" ON segment_discounts FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_segment_usage" ON segment_discount_usage FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_product_views" ON product_views FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_cms_content" ON cms_content FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_saved_items" ON saved_items FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_wishlists" ON shareable_wishlists FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_gift_purchases" ON gift_purchases FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_product_versions" ON product_versions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_customer_versions" ON customer_product_versions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_download_attempts" ON download_attempts FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_search_queries" ON search_queries FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_search_clicks" ON search_clicks FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_search_history" ON user_search_history FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_purchase_pairs" ON product_purchase_pairs FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_order_bumps" ON order_bumps FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_manage_upsells" ON post_purchase_upsells FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- Public read policies (for storefront)
CREATE POLICY "public_read_products" ON products FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_bundles" ON bundles FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_bundle_products" ON bundle_products FOR SELECT USING (true);
CREATE POLICY "public_read_reviews" ON product_reviews FOR SELECT USING (is_approved = true);
CREATE POLICY "public_read_blog" ON blog_posts FOR SELECT USING (is_published = true);
CREATE POLICY "public_read_blog_authors" ON blog_authors FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_blog_categories" ON blog_categories FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_cms" ON cms_content FOR SELECT USING (true);
CREATE POLICY "public_read_formats" ON product_formats FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_subscription_plans" ON subscription_plans FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_site_settings" ON site_settings FOR SELECT USING (true);
CREATE POLICY "public_read_discounts" ON discount_codes FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_versions" ON product_versions FOR SELECT USING (true);
CREATE POLICY "public_read_wishlists" ON shareable_wishlists FOR SELECT USING (is_public = true);

-- User-specific policies (with InitPlan optimization using (SELECT auth.uid()))
CREATE POLICY "users_view_own_profile" ON customers FOR SELECT
  USING (clerk_id = (SELECT auth.uid()::text));

CREATE POLICY "users_view_own_orders" ON orders FOR SELECT
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

CREATE POLICY "users_view_own_purchases" ON purchases FOR SELECT
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

CREATE POLICY "users_manage_saved_items" ON saved_items FOR ALL
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

CREATE POLICY "users_manage_own_wishlists" ON shareable_wishlists FOR ALL
  USING (user_id = (SELECT auth.uid()::text));

CREATE POLICY "users_view_own_rewards" ON review_rewards FOR SELECT
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

CREATE POLICY "users_view_own_search_history" ON user_search_history FOR SELECT
  USING (user_id = (SELECT auth.uid()::text));

CREATE POLICY "users_view_own_downloads" ON download_attempts FOR SELECT
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

CREATE POLICY "users_view_own_versions" ON customer_product_versions FOR SELECT
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

-- User ownership policies for user-generated content (with InitPlan optimization)
CREATE POLICY "users_insert_own_reviews" ON product_reviews FOR INSERT
  WITH CHECK (user_id = (SELECT auth.uid())::text);
CREATE POLICY "users_update_own_reviews" ON product_reviews FOR UPDATE
  USING (user_id = (SELECT auth.uid())::text) WITH CHECK (user_id = (SELECT auth.uid())::text);
CREATE POLICY "users_delete_own_reviews" ON product_reviews FOR DELETE
  USING (user_id = (SELECT auth.uid())::text);

CREATE POLICY "users_insert_own_votes" ON review_votes FOR INSERT
  WITH CHECK (user_id = (SELECT auth.uid())::text);
CREATE POLICY "users_update_own_votes" ON review_votes FOR UPDATE
  USING (user_id = (SELECT auth.uid())::text) WITH CHECK (user_id = (SELECT auth.uid())::text);
CREATE POLICY "users_delete_own_votes" ON review_votes FOR DELETE
  USING (user_id = (SELECT auth.uid())::text);

-- ============================================================================
-- SECTION 18: TRIGGERS
-- ============================================================================

-- Products
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Bundles
DROP TRIGGER IF EXISTS update_bundles_updated_at ON bundles;
CREATE TRIGGER update_bundles_updated_at BEFORE UPDATE ON bundles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Blog posts
DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON blog_posts;
CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON blog_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Email campaigns
DROP TRIGGER IF EXISTS update_email_campaigns_updated_at ON email_campaigns;
CREATE TRIGGER update_email_campaigns_updated_at BEFORE UPDATE ON email_campaigns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Discount codes
DROP TRIGGER IF EXISTS update_discount_codes_updated_at ON discount_codes;
CREATE TRIGGER update_discount_codes_updated_at BEFORE UPDATE ON discount_codes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Affiliates
DROP TRIGGER IF EXISTS update_affiliates_updated_at ON affiliates;
CREATE TRIGGER update_affiliates_updated_at BEFORE UPDATE ON affiliates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Subscriptions
DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Support conversations
DROP TRIGGER IF EXISTS update_support_conversations_updated_at ON support_conversations;
CREATE TRIGGER update_support_conversations_updated_at BEFORE UPDATE ON support_conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Customer segments
DROP TRIGGER IF EXISTS update_customer_segments_updated_at ON customer_segments;
CREATE TRIGGER update_customer_segments_updated_at BEFORE UPDATE ON customer_segments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Gift purchases
DROP TRIGGER IF EXISTS update_gift_purchases_updated_at ON gift_purchases;
CREATE TRIGGER update_gift_purchases_updated_at BEFORE UPDATE ON gift_purchases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Product versions
DROP TRIGGER IF EXISTS update_product_versions_updated_at ON product_versions;
CREATE TRIGGER update_product_versions_updated_at BEFORE UPDATE ON product_versions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 19: SEARCH FUNCTIONS (Security Hardened)
-- ============================================================================

-- Full-text search function
CREATE OR REPLACE FUNCTION search_products(
  search_query TEXT,
  category_filter TEXT DEFAULT NULL,
  format_filter TEXT DEFAULT NULL,
  min_price DECIMAL DEFAULT NULL,
  max_price DECIMAL DEFAULT NULL,
  result_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID, slug TEXT, name TEXT, description TEXT, short_description TEXT,
  price DECIMAL, original_price DECIMAL, category TEXT, category_label TEXT,
  format TEXT, format_label TEXT, image_url TEXT, featured BOOLEAN,
  bestseller BOOLEAN, specs JSONB, features JSONB, what_you_get JSONB,
  faq JSONB, download_url TEXT, created_at TIMESTAMPTZ, rank REAL
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id, p.slug, p.name, p.description, p.short_description,
    p.price, p.original_price, p.category, p.category_label,
    p.format, p.format_label, p.image_url, p.featured,
    p.bestseller, p.specs, p.features, p.what_you_get,
    p.faq, p.download_url, p.created_at,
    ts_rank(p.search_vector, plainto_tsquery('english', search_query)) AS rank
  FROM products p
  WHERE 
    p.is_active = true
    AND (search_query IS NULL OR search_query = '' OR p.search_vector @@ plainto_tsquery('english', search_query))
    AND (category_filter IS NULL OR category_filter = 'all' OR p.category = category_filter)
    AND (format_filter IS NULL OR format_filter = 'all' OR p.format = format_filter)
    AND (min_price IS NULL OR p.price >= min_price)
    AND (max_price IS NULL OR p.price <= max_price)
  ORDER BY 
    CASE WHEN search_query IS NOT NULL AND search_query != '' 
         THEN ts_rank(p.search_vector, plainto_tsquery('english', search_query)) 
         ELSE 0 END DESC,
    p.created_at DESC
  LIMIT result_limit;
END;
$$;

-- Fuzzy search function
CREATE OR REPLACE FUNCTION fuzzy_search_products(
  search_query TEXT,
  similarity_threshold REAL DEFAULT 0.3,
  result_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID, slug TEXT, name TEXT, short_description TEXT,
  price DECIMAL, image_url TEXT, category TEXT, similarity REAL
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id, p.slug, p.name, p.short_description,
    p.price, p.image_url, p.category,
    GREATEST(
      extensions.similarity(p.name, search_query),
      extensions.similarity(COALESCE(p.short_description, ''), search_query)
    ) AS similarity
  FROM products p
  WHERE 
    p.is_active = true
    AND (
      extensions.similarity(p.name, search_query) > similarity_threshold
      OR extensions.similarity(COALESCE(p.short_description, ''), search_query) > similarity_threshold
    )
  ORDER BY similarity DESC
  LIMIT result_limit;
END;
$$;

-- ============================================================================
-- SECTION 20: VIEWS (Security Invoker)
-- ============================================================================

-- Dashboard stats
CREATE OR REPLACE VIEW dashboard_stats WITH (security_invoker = true) AS
SELECT
  (SELECT COUNT(*) FROM orders WHERE status = 'completed') as total_orders,
  (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status = 'completed') as total_revenue,
  (SELECT COUNT(*) FROM customers) as total_customers,
  (SELECT COUNT(*) FROM products WHERE is_active = true) as active_products;

-- Bundles with products
CREATE OR REPLACE VIEW bundles_with_products WITH (security_invoker = true) AS
SELECT 
  b.*,
  COALESCE(
    json_agg(
      json_build_object(
        'id', p.id, 'name', p.name, 'slug', p.slug, 'price', p.price,
        'original_price', p.original_price, 'image_url', p.image_url, 'format_label', p.format_label
      ) ORDER BY bp.display_order
    ) FILTER (WHERE p.id IS NOT NULL), '[]'::json
  ) as products,
  COALESCE(SUM(COALESCE(p.original_price, p.price)), 0) as total_value,
  COUNT(p.id) as product_count
FROM bundles b
LEFT JOIN bundle_products bp ON b.id = bp.bundle_id
LEFT JOIN products p ON bp.product_id = p.id AND p.is_active = true
GROUP BY b.id;

-- Affiliate stats
CREATE OR REPLACE VIEW affiliate_stats_view WITH (security_invoker = true) AS
SELECT 
  a.id, a.clerk_id, a.name, a.email, a.referral_code, a.status,
  a.commission_rate, a.total_earnings, a.pending_balance, a.paid_out,
  a.total_clicks, a.total_conversions,
  CASE WHEN a.total_clicks > 0 
    THEN ROUND((a.total_conversions::DECIMAL / a.total_clicks) * 100, 2)
    ELSE 0 END as conversion_rate,
  a.created_at
FROM affiliates a WHERE a.status = 'approved';

-- Active subscriptions
CREATE OR REPLACE VIEW active_subscriptions_view WITH (security_invoker = true) AS
SELECT 
  s.*, c.clerk_id, c.email as customer_email,
  p.name as plan_name, p.price as plan_price, p.billing_interval, p.discount_percent
FROM subscriptions s
JOIN customers c ON s.customer_id = c.id
LEFT JOIN subscription_plans p ON s.plan_id = p.id
WHERE s.status IN ('active', 'trialing', 'past_due');

-- ============================================================================
-- SECTION 21: SEED DATA
-- ============================================================================

-- Default admin emails (UPDATE THESE!)
INSERT INTO admin_emails (email) VALUES 
  ('scalewithalap@gmail.com'),
  ('alap@zeroheadache.co')
ON CONFLICT (email) DO NOTHING;

-- Default site settings
INSERT INTO site_settings (key, value) VALUES 
  ('subscriber_discount_percent', '{"value": 10}'::jsonb),
  ('subscriber_discount_stackable', '{"value": true}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Default subscription plans
INSERT INTO subscription_plans (name, slug, description, price, billing_interval, discount_percent, is_popular, features) VALUES
  ('Monthly Premium', 'monthly', 'Access exclusive products and get 10% off all purchases', 9.99, 'month', 10.00, FALSE,
   '["Access to subscriber-exclusive products", "10% discount on all purchases", "Priority support", "Early access to new releases"]'::jsonb),
  ('Yearly Premium', 'yearly', 'Best value - Save 20% with annual billing', 149.99, 'year', 10.00, TRUE,
   '["Access to subscriber-exclusive products", "10% discount on all purchases", "Priority support", "Early access to new releases", "Save 33% vs monthly"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- Default discount codes
INSERT INTO discount_codes (code, description, discount_type, discount_value, first_purchase_only) VALUES 
  ('WELCOME10', 'Welcome discount for new customers', 'percentage', 10, TRUE),
  ('SAVE20', 'Save $20 on orders over $50', 'fixed', 20, FALSE)
ON CONFLICT (code) DO NOTHING;

-- Default segment definitions
INSERT INTO segment_definitions (name, description, color, conditions, auto_tags, priority, is_system) VALUES
  ('Champions', 'Best customers - high value, frequent, recent buyers', '#22c55e', 
   '{"min_recency_score": 4, "min_frequency_score": 4, "min_monetary_score": 4}', ARRAY['champion', 'vip'], 100, TRUE),
  ('Loyal Customers', 'Regular customers with consistent purchasing', '#3b82f6',
   '{"min_frequency_score": 4, "min_monetary_score": 3}', ARRAY['loyal'], 90, TRUE),
  ('At Risk', 'Previously good customers showing declining activity', '#f59e0b',
   '{"min_frequency_score": 2, "min_days_since_purchase": 60}', ARRAY['at-risk'], 60, TRUE)
ON CONFLICT (name) DO NOTHING;

-- Default CMS content
INSERT INTO cms_content (key, content_type, value) VALUES
  ('hero_headline', 'text', '{"text": "Digital Products for Ambitious Minds"}'::jsonb),
  ('hero_subheadline', 'text', '{"text": "Premium resources to accelerate your journey to success."}'::jsonb),
  ('hero_cta_text', 'text', '{"text": "Explore Products"}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Download settings
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO site_settings (key, value) VALUES
  ('download_expiry_days', '{"value": 365}'::jsonb),
  ('affiliate_commission_rate', '{"value": 10}'::jsonb),
  ('affiliate_cookie_duration_days', '{"value": 30}'::jsonb),
  ('affiliate_min_payout_threshold', '{"value": 50}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- STORAGE BUCKETS
-- ============================================================================

-- Products bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('products', 'products', false)
ON CONFLICT DO NOTHING;

-- Chat attachments bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-attachments', 'chat-attachments', false)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SECTION: MARKETING POPUPS
-- ============================================================================

CREATE TABLE IF NOT EXISTS marketing_popups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  
  -- Targeting
  target_audience TEXT DEFAULT 'first_time', -- 'all', 'guests', 'logged_in', 'first_time'
  show_on_pages TEXT[] DEFAULT ARRAY['*']::TEXT[], -- URL patterns (* = all pages)
  
  -- Triggers
  trigger_type TEXT DEFAULT 'time_delay', -- 'time_delay', 'exit_intent', 'scroll_depth'
  trigger_delay_seconds INTEGER DEFAULT 10,
  trigger_scroll_percent INTEGER DEFAULT 50,
  
  -- Frequency
  frequency TEXT DEFAULT 'once_per_user', -- 'once_per_user', 'once_per_session', 'every_visit'
  cooldown_hours INTEGER DEFAULT 24,
  
  -- Positioning
  position TEXT DEFAULT 'center', -- 'center', 'bottom_right', 'bottom_left', 'top_bar'
  animation TEXT DEFAULT 'fade', -- 'fade', 'slide_up', 'slide_in'
  
  -- Content
  title TEXT NOT NULL,
  description TEXT,
  button_text TEXT DEFAULT 'Submit',
  button_url TEXT,
  image_url TEXT,
  success_title TEXT DEFAULT 'Success!',
  success_message TEXT DEFAULT 'Thank you for subscribing!',
  footer_text TEXT DEFAULT 'No spam, ever. Unsubscribe anytime.',
  
  -- Form Settings
  show_email_field BOOLEAN DEFAULT true,
  show_name_field BOOLEAN DEFAULT false,
  email_required BOOLEAN DEFAULT true,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for marketing_popups
CREATE INDEX IF NOT EXISTS idx_marketing_popups_active ON marketing_popups(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_marketing_popups_slug ON marketing_popups(slug);

-- Enable Row Level Security
ALTER TABLE marketing_popups ENABLE ROW LEVEL SECURITY;

-- RLS Policies for marketing_popups
-- Public can read active popups only
CREATE POLICY "Allow public read active popups"
  ON marketing_popups FOR SELECT
  USING (is_active = true);

-- Admin management via service role only (no overly permissive authenticated access)
CREATE POLICY "service_manage_marketing_popups"
  ON marketing_popups FOR ALL
  USING ((SELECT auth.role()) = 'service_role');

-- Default First Order popup
INSERT INTO marketing_popups (
  name, slug, is_active, target_audience, trigger_type, trigger_delay_seconds,
  frequency, cooldown_hours, position, animation, title, description,
  button_text, success_title, success_message, footer_text, show_email_field, show_name_field
) VALUES (
  'First Order Discount', 'first-order-discount', true, 'first_time', 'time_delay', 10,
  'once_per_user', 6, 'center', 'fade', 'Get 10% Off Your First Order',
  'Join our newsletter and get exclusive tips, early access to new products, and a special discount on your first purchase.',
  'Get My 10% Off', 'You''re In! 🎉',
  'Thanks for subscribing! Check your inbox for your welcome email and exclusive discount code.',
  'No spam, ever. Unsubscribe anytime.', true, true
) ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- SECTION 19: AI STUDIO MONETIZATION - CREDIT SYSTEM
-- ============================================================================

-- Add AI monetization columns to subscription_plans
ALTER TABLE subscription_plans 
  ADD COLUMN IF NOT EXISTS tier_slug TEXT,
  ADD COLUMN IF NOT EXISTS monthly_credits INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS includes_ai_features BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS store_discount_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS has_exclusive_access BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS has_priority_support BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS has_early_access BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS has_premium_products_access BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Create indexes for subscription_plans
CREATE INDEX IF NOT EXISTS idx_subscription_plans_tier ON subscription_plans(tier_slug);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_display_order ON subscription_plans(display_order);

-- Customer credit balances (main credit ledger)
CREATE TABLE IF NOT EXISTS customer_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  clerk_id TEXT,
  
  -- Subscription credits (reset monthly)
  subscription_credits INTEGER DEFAULT 0,
  subscription_credits_used INTEGER DEFAULT 0,
  subscription_cycle_start TIMESTAMPTZ,
  subscription_cycle_end TIMESTAMPTZ,
  
  -- Top-up credits (never expire)
  topup_credits INTEGER DEFAULT 0,
  
  -- Computed fields
  total_available INTEGER GENERATED ALWAYS AS (
    GREATEST(subscription_credits - subscription_credits_used, 0) + topup_credits
  ) STORED,
  
  -- Tier info (denormalized for fast access)
  current_tier TEXT DEFAULT 'free',
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(customer_id)
);

-- Credit transactions (immutable audit log)
CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  
  -- Transaction details
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'subscription_grant',
    'subscription_reset',
    'usage',
    'topup_purchase',
    'refund',
    'admin_adjustment',
    'promotion'
  )),
  
  -- Credit movement
  credits_delta INTEGER NOT NULL,
  credits_before INTEGER NOT NULL,
  credits_after INTEGER NOT NULL,
  
  -- Source identification
  source_type TEXT,
  source_id TEXT,
  
  -- Feature used (for usage transactions)
  feature TEXT,
  
  -- Metadata
  description TEXT,
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit top-up packs (product definitions - managed via Admin Panel)
CREATE TABLE IF NOT EXISTS credit_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  credits INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  paddle_price_id TEXT UNIQUE,
  badge_text TEXT,
  badge_color TEXT DEFAULT '#6366f1',
  is_popular BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Top-up purchases (linked to orders)
CREATE TABLE IF NOT EXISTS credit_topup_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  credit_pack_id UUID NOT NULL REFERENCES credit_packs(id),
  order_id UUID REFERENCES orders(id),
  paddle_transaction_id TEXT,
  credits_purchased INTEGER NOT NULL,
  amount_paid DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 20: AI FEATURE TABLES
-- ============================================================================

-- AI generations log (each generation = 1 credit)
CREATE TABLE IF NOT EXISTS ai_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  
  -- Generation details
  feature TEXT NOT NULL CHECK (feature IN (
    'content_studio',
    'business_brain', 
    'prompt_library',
    'document_review',
    'support_chat'
  )),
  generation_type TEXT NOT NULL,
  
  -- Input/Output
  input_prompt TEXT NOT NULL,
  input_context JSONB DEFAULT '{}',
  output_content TEXT NOT NULL,
  
  -- Token tracking
  input_tokens INTEGER,
  output_tokens INTEGER,
  total_tokens INTEGER,
  model_used TEXT DEFAULT 'gemini-2.5-flash-lite-preview-09-2025',
  
  -- Credit charged
  credits_charged INTEGER DEFAULT 1,
  credit_transaction_id UUID REFERENCES credit_transactions(id),
  
  -- User feedback
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  is_saved BOOLEAN DEFAULT FALSE,
  
  -- Performance
  latency_ms INTEGER,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Brand voice profiles
CREATE TABLE IF NOT EXISTS ai_brand_voices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default',
  tone TEXT,
  style_guidelines TEXT,
  example_content TEXT[] DEFAULT '{}',
  vocabulary JSONB DEFAULT '{}',
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, name)
);

-- AI Prompt library (user custom prompts)
CREATE TABLE IF NOT EXISTS ai_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  variables JSONB DEFAULT '[]',
  target_ai TEXT DEFAULT 'universal',
  is_public BOOLEAN DEFAULT FALSE,
  is_system BOOLEAN DEFAULT FALSE,
  usage_count INTEGER DEFAULT 0,
  rating_avg DECIMAL(3,2) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Admin-managed prompts (curated prompt library)
CREATE TABLE IF NOT EXISTS prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  tags TEXT[] DEFAULT '{}',
  target_ai TEXT DEFAULT 'universal',
  is_premium BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  rating_avg NUMERIC(3,2) DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Business context for Business Brain
CREATE TABLE IF NOT EXISTS ai_business_contexts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  business_name TEXT,
  business_type TEXT,
  industry TEXT,
  target_audience TEXT,
  main_challenges TEXT[] DEFAULT '{}',
  goals TEXT[] DEFAULT '{}',
  products_context TEXT,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id)
);

-- Business Brain conversations
CREATE TABLE IF NOT EXISTS ai_brain_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  title TEXT,
  messages JSONB NOT NULL DEFAULT '[]',
  summary TEXT,
  is_archived BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document reviews
CREATE TABLE IF NOT EXISTS ai_document_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN (
    'contract', 'pitch_deck', 'sales_page', 'proposal', 'agreement', 'other'
  )),
  storage_path TEXT,
  file_size_bytes BIGINT,
  extracted_text TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'processing', 'completed', 'failed'
  )),
  overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
  risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  analysis_result JSONB,
  flags JSONB DEFAULT '[]',
  recommendations JSONB DEFAULT '[]',
  processing_time_ms INTEGER,
  credits_charged INTEGER DEFAULT 1,
  credit_transaction_id UUID REFERENCES credit_transactions(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Support knowledge base (managed via Admin Panel)
CREATE TABLE IF NOT EXISTS ai_support_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  keywords TEXT[] DEFAULT '{}',
  usage_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 21: AI INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_customer_credits_customer ON customer_credits(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_credits_tier ON customer_credits(current_tier);
CREATE INDEX IF NOT EXISTS idx_customer_credits_clerk ON customer_credits(clerk_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_customer ON credit_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created ON credit_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_credit_topup_purchases_customer ON credit_topup_purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_customer ON ai_generations(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_feature ON ai_generations(feature);
CREATE INDEX IF NOT EXISTS idx_ai_generations_created ON ai_generations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_prompts_category ON ai_prompts(category);
CREATE INDEX IF NOT EXISTS idx_ai_prompts_public ON ai_prompts(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_ai_prompts_system ON ai_prompts(is_system) WHERE is_system = true;
CREATE INDEX IF NOT EXISTS idx_prompts_category ON prompts(category);
CREATE INDEX IF NOT EXISTS idx_prompts_is_premium ON prompts(is_premium);
CREATE INDEX IF NOT EXISTS idx_prompts_is_active ON prompts(is_active);
CREATE INDEX IF NOT EXISTS idx_ai_brain_conversations_customer ON ai_brain_conversations(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_document_reviews_customer ON ai_document_reviews(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_document_reviews_status ON ai_document_reviews(status);
CREATE INDEX IF NOT EXISTS idx_ai_support_knowledge_category ON ai_support_knowledge(category);

-- ============================================================================
-- SECTION 22: AI ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE customer_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_topup_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_brand_voices ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_business_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_brain_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_document_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_support_knowledge ENABLE ROW LEVEL SECURITY;

-- Service role access (for API routes) - Using proper auth.role() check
CREATE POLICY "service_customer_credits" ON customer_credits FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_credit_transactions" ON credit_transactions FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_credit_topup_purchases" ON credit_topup_purchases FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_ai_generations" ON ai_generations FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_ai_brand_voices" ON ai_brand_voices FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_ai_business_contexts" ON ai_business_contexts FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_ai_brain_conversations" ON ai_brain_conversations FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_ai_document_reviews" ON ai_document_reviews FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "service_ai_support_knowledge" ON ai_support_knowledge FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- Public read policies for AI features
CREATE POLICY "allow_read_credit_packs" ON credit_packs FOR SELECT USING (is_active = true);
CREATE POLICY "allow_read_ai_prompts" ON ai_prompts FOR SELECT USING (is_public = true OR is_system = true);
CREATE POLICY "allow_read_prompts" ON prompts FOR SELECT USING (is_active = true);

-- ============================================================================
-- SECTION 23: AI CREDIT MANAGEMENT FUNCTIONS
-- ============================================================================

-- Function: Consume credits (called on each AI generation)
CREATE OR REPLACE FUNCTION consume_credit(
  p_customer_id UUID,
  p_feature TEXT,
  p_credits INTEGER DEFAULT 1
)
RETURNS TABLE(success BOOLEAN, credits_remaining INTEGER, error_message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits customer_credits%ROWTYPE;
  v_credits_before INTEGER;
  v_credits_after INTEGER;
  v_sub_remaining INTEGER;
  v_topup_needed INTEGER;
BEGIN
  -- Lock the row for update
  SELECT * INTO v_credits 
  FROM customer_credits 
  WHERE customer_id = p_customer_id 
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 0, 'No credit account found'::TEXT;
    RETURN;
  END IF;
  
  -- Calculate available credits
  v_credits_before := v_credits.total_available;
  
  IF v_credits_before < p_credits THEN
    RETURN QUERY SELECT FALSE, v_credits_before, 'Insufficient credits'::TEXT;
    RETURN;
  END IF;
  
  -- Calculate subscription remaining
  v_sub_remaining := GREATEST(v_credits.subscription_credits - v_credits.subscription_credits_used, 0);
  
  -- Consume from subscription credits first, then top-up
  IF v_sub_remaining >= p_credits THEN
    -- Use subscription credits only
    UPDATE customer_credits 
    SET subscription_credits_used = subscription_credits_used + p_credits,
        updated_at = NOW()
    WHERE customer_id = p_customer_id;
  ELSE
    -- Use remaining subscription credits + top-up credits
    v_topup_needed := p_credits - v_sub_remaining;
    
    UPDATE customer_credits 
    SET subscription_credits_used = subscription_credits,
        topup_credits = topup_credits - v_topup_needed,
        updated_at = NOW()
    WHERE customer_id = p_customer_id;
  END IF;
  
  -- Get new balance
  SELECT total_available INTO v_credits_after
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta, 
    credits_before, credits_after, source_type, feature
  ) VALUES (
    p_customer_id, 'usage', -p_credits,
    v_credits_before, v_credits_after, 'ai_generation', p_feature
  );
  
  RETURN QUERY SELECT TRUE, v_credits_after, NULL::TEXT;
END;
$$;

-- Function: Grant subscription credits (called on subscription start/renewal)
CREATE OR REPLACE FUNCTION grant_subscription_credits(
  p_customer_id UUID,
  p_tier TEXT,
  p_credits INTEGER,
  p_cycle_start TIMESTAMPTZ,
  p_cycle_end TIMESTAMPTZ
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits_before INTEGER;
  v_topup_credits INTEGER;
BEGIN
  -- Get current balance and topup credits
  SELECT COALESCE(total_available, 0), COALESCE(topup_credits, 0) 
  INTO v_credits_before, v_topup_credits
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Upsert credit record
  INSERT INTO customer_credits (
    customer_id, subscription_credits, subscription_credits_used,
    subscription_cycle_start, subscription_cycle_end, current_tier, topup_credits
  ) VALUES (
    p_customer_id, p_credits, 0,
    p_cycle_start, p_cycle_end, p_tier, COALESCE(v_topup_credits, 0)
  )
  ON CONFLICT (customer_id) DO UPDATE SET
    subscription_credits = p_credits,
    subscription_credits_used = 0,
    subscription_cycle_start = p_cycle_start,
    subscription_cycle_end = p_cycle_end,
    current_tier = p_tier,
    updated_at = NOW();
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta,
    credits_before, credits_after, source_type, description
  ) VALUES (
    p_customer_id, 'subscription_grant', p_credits,
    COALESCE(v_credits_before, 0), 
    p_credits + COALESCE(v_topup_credits, 0),
    'subscription',
    'Monthly credit allocation for ' || p_tier || ' tier'
  );
END;
$$;

-- Function: Add top-up credits (called after purchase)
CREATE OR REPLACE FUNCTION add_topup_credits(
  p_customer_id UUID,
  p_credits INTEGER,
  p_source_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits_before INTEGER;
  v_credits_after INTEGER;
BEGIN
  -- Get current balance
  SELECT COALESCE(total_available, 0) INTO v_credits_before
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Add credits (create record if not exists)
  INSERT INTO customer_credits (customer_id, topup_credits, current_tier)
  VALUES (p_customer_id, p_credits, 'free')
  ON CONFLICT (customer_id) DO UPDATE SET
    topup_credits = customer_credits.topup_credits + p_credits,
    updated_at = NOW();
  
  -- Get new balance
  SELECT total_available INTO v_credits_after
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta,
    credits_before, credits_after, source_type, source_id, description
  ) VALUES (
    p_customer_id, 'topup_purchase', p_credits,
    COALESCE(v_credits_before, 0), v_credits_after, 'topup', p_source_id,
    'Purchased ' || p_credits || ' credit top-up pack'
  );
END;
$$;

-- Function: Admin credit adjustment
CREATE OR REPLACE FUNCTION admin_adjust_credits(
  p_customer_id UUID,
  p_credits_delta INTEGER,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits_before INTEGER;
  v_credits_after INTEGER;
BEGIN
  -- Get current balance
  SELECT COALESCE(total_available, 0) INTO v_credits_before
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Adjust top-up credits (admin adjustments go to topup pool)
  INSERT INTO customer_credits (customer_id, topup_credits, current_tier)
  VALUES (p_customer_id, GREATEST(p_credits_delta, 0), 'free')
  ON CONFLICT (customer_id) DO UPDATE SET
    topup_credits = GREATEST(customer_credits.topup_credits + p_credits_delta, 0),
    updated_at = NOW();
  
  -- Get new balance
  SELECT total_available INTO v_credits_after
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta,
    credits_before, credits_after, source_type, description
  ) VALUES (
    p_customer_id, 'admin_adjustment', p_credits_delta,
    COALESCE(v_credits_before, 0), v_credits_after, 'admin', p_reason
  );
END;
$$;

-- ============================================================================
-- SECTION 24: AI VIEWS FOR ADMIN DASHBOARD
-- ============================================================================

-- Credit usage summary view
CREATE OR REPLACE VIEW credit_usage_summary 
WITH (security_invoker = on) AS
SELECT 
  cc.customer_id,
  c.email as customer_email,
  cc.current_tier,
  cc.subscription_credits,
  cc.subscription_credits_used,
  cc.subscription_credits - cc.subscription_credits_used as subscription_remaining,
  cc.topup_credits,
  cc.total_available,
  cc.subscription_cycle_start,
  cc.subscription_cycle_end,
  (SELECT COUNT(*) FROM ai_generations ag WHERE ag.customer_id = cc.customer_id) as total_generations,
  (SELECT COUNT(*) FROM ai_generations ag WHERE ag.customer_id = cc.customer_id AND ag.created_at >= cc.subscription_cycle_start) as cycle_generations
FROM customer_credits cc
JOIN customers c ON c.id = cc.customer_id;

-- AI feature usage summary
CREATE OR REPLACE VIEW ai_feature_usage_summary 
WITH (security_invoker = on) AS
SELECT 
  feature,
  DATE_TRUNC('day', created_at) as date,
  COUNT(*) as generation_count,
  AVG(latency_ms)::INTEGER as avg_latency_ms,
  SUM(total_tokens) as total_tokens
FROM ai_generations
GROUP BY feature, DATE_TRUNC('day', created_at)
ORDER BY date DESC, feature;

-- ============================================================================
-- SECTION 25: AI UPDATE TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS update_credit_packs_updated_at ON credit_packs;
CREATE TRIGGER update_credit_packs_updated_at BEFORE UPDATE ON credit_packs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_brand_voices_updated_at ON ai_brand_voices;
CREATE TRIGGER update_ai_brand_voices_updated_at BEFORE UPDATE ON ai_brand_voices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_prompts_updated_at ON ai_prompts;
CREATE TRIGGER update_ai_prompts_updated_at BEFORE UPDATE ON ai_prompts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_prompts_updated_at ON prompts;
CREATE TRIGGER update_prompts_updated_at BEFORE UPDATE ON prompts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_business_contexts_updated_at ON ai_business_contexts;
CREATE TRIGGER update_ai_business_contexts_updated_at BEFORE UPDATE ON ai_business_contexts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_brain_conversations_updated_at ON ai_brain_conversations;
CREATE TRIGGER update_ai_brain_conversations_updated_at BEFORE UPDATE ON ai_brain_conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_document_reviews_updated_at ON ai_document_reviews;
CREATE TRIGGER update_ai_document_reviews_updated_at BEFORE UPDATE ON ai_document_reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_support_knowledge_updated_at ON ai_support_knowledge;
CREATE TRIGGER update_ai_support_knowledge_updated_at BEFORE UPDATE ON ai_support_knowledge
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECTION 26: SEED DATA - AI SUBSCRIPTION PLANS
-- ============================================================================

-- Update existing subscription_plans with tier info, or insert new ones
INSERT INTO subscription_plans (
  name, slug, description, price, billing_interval, 
  tier_slug, monthly_credits, discount_percent, 
  includes_ai_features, is_popular, store_discount_percent,
  has_exclusive_access, has_priority_support, has_early_access, 
  has_premium_products_access, display_order, features
) VALUES 
  -- Starter Tier
  ('AI Starter Monthly', 'ai-starter-monthly', 
   'AI-powered content creation with 100 monthly credits',
   25.00, 'month', 'starter', 100, 0, TRUE, FALSE, 5.00,
   TRUE, FALSE, FALSE, FALSE, 1,
   '["100 AI credits/month", "AI Content Studio", "AI Support Chat", "Prompt Library access", "5% store discount", "Subscriber-exclusive products"]'::jsonb),
   
  ('AI Starter Annual', 'ai-starter-annual',
   'AI-powered content creation - Save 20% annually',
   240.00, 'year', 'starter', 100, 20, TRUE, FALSE, 5.00,
   TRUE, FALSE, FALSE, FALSE, 2,
   '["100 AI credits/month", "AI Content Studio", "AI Support Chat", "Prompt Library access", "5% store discount", "Subscriber-exclusive products", "Save $60/year"]'::jsonb),
   
  -- Pro Tier
  ('AI Pro Monthly', 'ai-pro-monthly',
   'Full AI suite with Business Brain and Document Review',
   50.00, 'month', 'pro', 250, 0, TRUE, TRUE, 10.00,
   TRUE, TRUE, TRUE, TRUE, 3,
   '["250 AI credits/month", "Everything in Starter", "Unified Business Brain AI", "AI Contract/Pitch Review", "Brand Voice Training", "Priority support", "Early access", "Premium products"]'::jsonb),
   
  ('AI Pro Annual', 'ai-pro-annual',
   'Full AI suite - Save 20% annually',
   480.00, 'year', 'pro', 250, 20, TRUE, TRUE, 10.00,
   TRUE, TRUE, TRUE, TRUE, 4,
   '["250 AI credits/month", "Everything in Starter", "Unified Business Brain AI", "AI Contract/Pitch Review", "Brand Voice Training", "Priority support", "Early access", "Premium products", "Save $120/year"]'::jsonb),
   
  -- Elite Tier
  ('AI Elite Monthly', 'ai-elite-monthly',
   'Maximum power with 1500 credits and advanced features',
   200.00, 'month', 'elite', 1500, 0, TRUE, FALSE, 15.00,
   TRUE, TRUE, TRUE, TRUE, 5,
   '["1500 AI credits/month", "Everything in Pro", "Advanced analytics", "API access (coming soon)", "White-glove onboarding", "15% store discount"]'::jsonb),
   
  ('AI Elite Annual', 'ai-elite-annual',
   'Maximum power - Save 20% annually',
   1920.00, 'year', 'elite', 1500, 20, TRUE, FALSE, 15.00,
   TRUE, TRUE, TRUE, TRUE, 6,
   '["1500 AI credits/month", "Everything in Pro", "Advanced analytics", "API access (coming soon)", "White-glove onboarding", "15% store discount", "Save $480/year"]'::jsonb)
ON CONFLICT (slug) DO UPDATE SET
  tier_slug = EXCLUDED.tier_slug,
  monthly_credits = EXCLUDED.monthly_credits,
  includes_ai_features = EXCLUDED.includes_ai_features,
  store_discount_percent = EXCLUDED.store_discount_percent,
  has_exclusive_access = EXCLUDED.has_exclusive_access,
  has_priority_support = EXCLUDED.has_priority_support,
  has_early_access = EXCLUDED.has_early_access,
  has_premium_products_access = EXCLUDED.has_premium_products_access,
  display_order = EXCLUDED.display_order,
  features = EXCLUDED.features;

-- Insert credit packs
INSERT INTO credit_packs (name, slug, description, credits, price, is_popular, display_order) VALUES
  ('Boost Pack', 'boost', 'Perfect for occasional extra usage', 50, 10.00, FALSE, 1),
  ('Power Pack', 'power', 'Best value for regular users', 150, 25.00, TRUE, 2),
  ('Mega Pack', 'mega', 'Maximum savings for power users', 500, 75.00, FALSE, 3)
ON CONFLICT (slug) DO UPDATE SET
  credits = EXCLUDED.credits,
  price = EXCLUDED.price,
  description = EXCLUDED.description;

-- ============================================================================
-- SECTION 27: SEED DATA - CURATED PROMPT LIBRARY
-- ============================================================================

-- Only insert if prompts table is empty
INSERT INTO prompts (title, description, prompt_text, category, tags, is_premium, display_order)
SELECT * FROM (VALUES

-- Social Media prompts
('Viral Social Media Hook', 
 'Generate attention-grabbing hooks for social media posts that stop the scroll',
 'Create 5 viral hook options for a social media post about [TOPIC]. Each hook should:
- Be under 10 words
- Create curiosity or urgency
- Be emotionally engaging
- Work for [PLATFORM]

Format: Number each hook and explain why it works.',
 'social_media', 
 ARRAY['viral', 'hooks', 'engagement'],
 false, 1),

('30-Day Content Calendar',
 'Generate a month''s worth of social media content ideas',
 'Create a 30-day social media content calendar for [BUSINESS TYPE] targeting [AUDIENCE].

Include for each day:
- Post type (carousel, reel, story, static)
- Hook/headline
- Key message or CTA
- Hashtag suggestions (3-5)

Mix content pillars:
- Educational (40%)
- Entertaining (30%)
- Promotional (20%)
- Community/Engagement (10%)',
 'social_media',
 ARRAY['content calendar', 'planning', 'strategy'],
 true, 2),

-- Email prompts
('High-Converting Email Subject Line',
 'Generate email subject lines that maximize open rates',
 'Generate 10 email subject lines for [EMAIL PURPOSE] targeting [AUDIENCE].

Requirements:
- Mix of curiosity, urgency, and benefit-driven
- Under 50 characters each
- No spam trigger words
- Include emoji options

For each, rate its predicted open rate (Low/Medium/High) and explain why.',
 'email',
 ARRAY['email', 'subject lines', 'conversions'],
 false, 3),

('Email Welcome Sequence',
 'Create a 5-email nurture sequence for new subscribers',
 'Create a 5-email welcome sequence for [BUSINESS TYPE].

For each email, provide:
1. Subject line (and preview text)
2. Email purpose/goal
3. Full email copy
4. Call-to-action

Sequence structure:
- Email 1: Welcome + Brand story + Quick win
- Email 2: Value delivery + Share top resource
- Email 3: Social proof + Case study
- Email 4: Address common objection
- Email 5: Soft pitch with special offer

Tone: [CASUAL/PROFESSIONAL/FRIENDLY]',
 'email',
 ARRAY['email sequence', 'nurture', 'automation'],
 true, 4),

-- Copywriting prompts
('Product Description Writer',
 'Create compelling product descriptions that sell',
 'Write a compelling product description for [PRODUCT NAME].

Product details:
- Features: [LIST FEATURES]
- Target audience: [AUDIENCE]
- Price point: [PRICE]
- Unique selling point: [USP]

Include:
1. Headline (benefit-focused)
2. Opening hook (problem/solution)
3. Feature bullets with benefits
4. Social proof placeholder
5. Call-to-action

Tone: [TONE]',
 'copywriting',
 ARRAY['product', 'ecommerce', 'descriptions'],
 false, 5),

-- Sales prompts
('AIDA Sales Framework',
 'Structure any sales message using the proven AIDA framework',
 'Create a sales message for [PRODUCT/SERVICE] using the AIDA framework.

Context:
- Product: [PRODUCT]
- Target audience: [AUDIENCE]
- Main pain point: [PAIN POINT]
- Key benefit: [BENEFIT]

Structure:
**Attention:** Grab attention with a bold statement or question
**Interest:** Build interest by addressing their specific situation
**Desire:** Create desire by painting the transformation
**Action:** Clear, compelling call-to-action

Tone: [TONE]
Length: [SHORT/MEDIUM/LONG]',
 'sales',
 ARRAY['AIDA', 'framework', 'sales copy'],
 false, 6),

-- Strategy prompts
('Competitor Analysis Prompt',
 'Analyze competitors and identify strategic opportunities',
 'Analyze my competitor for strategic insights.

My business: [YOUR BUSINESS]
Competitor: [COMPETITOR NAME]
Competitor website/info: [URL OR DETAILS]

Analyze:
1. **Positioning**: How do they position themselves?
2. **Messaging**: What are their key messages?
3. **Strengths**: What do they do well?
4. **Weaknesses**: Where are their gaps?
5. **Opportunities**: How can I differentiate?

Provide actionable recommendations for each area.',
 'strategy',
 ARRAY['competitor', 'analysis', 'strategy'],
 false, 7),

-- Marketing prompts
('Value Proposition Canvas',
 'Create a compelling value proposition for your offering',
 'Create a value proposition for [PRODUCT/SERVICE].

Target customer:
- Segment: [SEGMENT]
- Job-to-be-done: [MAIN JOB]
- Current solution: [CURRENT SOLUTION]

Provide:
1. Customer profile
   - Jobs (functional, emotional, social)
   - Pains (top 5)
   - Gains (top 5)

2. Value map
   - Products/services offered
   - Pain relievers (how you address each pain)
   - Gain creators (how you deliver each gain)

3. Value proposition statement',
 'marketing',
 ARRAY['value proposition', 'positioning', 'strategy'],
 false, 8),

-- Productivity prompts
('Meeting Agenda Generator',
 'Create effective meeting agendas that drive results',
 'Create a meeting agenda for [MEETING TYPE].

Meeting details:
- Purpose: [PURPOSE]
- Attendees: [WHO]
- Duration: [TIME]
- Desired outcome: [OUTCOME]

Include:
1. Pre-meeting prep (what attendees should review)
2. Time-boxed agenda items with:
   - Topic
   - Owner
   - Time allocation
   - Goal (inform, discuss, decide)
3. Action items template
4. Follow-up cadence

Make it focused and results-oriented.',
 'productivity',
 ARRAY['meetings', 'agenda', 'productivity'],
 false, 9),

('Weekly Review Template',
 'Structure your weekly planning and reflection',
 'Create a weekly review and planning template.

Context:
- Role: [YOUR ROLE]
- Key focus areas: [AREAS]
- Current projects: [PROJECTS]

Template sections:
1. **Last Week Review**
   - Wins/Accomplishments
   - Lessons learned
   - What didn''t work

2. **This Week Planning**
   - Top 3 priorities (must complete)
   - Secondary goals
   - Potential blockers

3. **Energy Management**
   - High-energy work slots
   - Focus blocks',
 'productivity',
 ARRAY['planning', 'review', 'productivity'],
 false, 10)

) AS v(title, description, prompt_text, category, tags, is_premium, display_order)
WHERE NOT EXISTS (SELECT 1 FROM prompts LIMIT 1);

-- ============================================================================
-- SECTION 28: FAQ SYSTEM
-- ============================================================================

-- FAQ Categories Table
CREATE TABLE IF NOT EXISTS faq_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  display_order INTEGER DEFAULT 0,
  icon TEXT DEFAULT 'help-circle',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- FAQs Table
CREATE TABLE IF NOT EXISTS faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES faq_categories(id) ON DELETE SET NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_faqs_category_id ON faqs(category_id);
CREATE INDEX IF NOT EXISTS idx_faqs_display_order ON faqs(display_order);
CREATE INDEX IF NOT EXISTS idx_faqs_is_active ON faqs(is_active);
CREATE INDEX IF NOT EXISTS idx_faq_categories_slug ON faq_categories(slug);
CREATE INDEX IF NOT EXISTS idx_faq_categories_display_order ON faq_categories(display_order);

-- Updated_at triggers
DROP TRIGGER IF EXISTS update_faq_categories_updated_at ON faq_categories;
CREATE TRIGGER update_faq_categories_updated_at
  BEFORE UPDATE ON faq_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_faqs_updated_at ON faqs;
CREATE TRIGGER update_faqs_updated_at
  BEFORE UPDATE ON faqs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE faq_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "public_read_active_faq_categories" ON faq_categories 
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "service_manage_faq_categories" ON faq_categories 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

CREATE POLICY "public_read_active_faqs" ON faqs 
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "service_manage_faqs" ON faqs 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- Seed default FAQ categories
INSERT INTO faq_categories (name, slug, description, display_order, icon) VALUES
  ('General', 'general', 'General questions about our platform', 1, 'info'),
  ('Accounts', 'accounts', 'Account management and login issues', 2, 'user'),
  ('Billing & Payments', 'billing', 'Payment methods, invoices, and refunds', 3, 'credit-card'),
  ('AI Tools', 'ai-tools', 'Questions about our AI-powered features', 4, 'sparkles'),
  ('Products & Downloads', 'products', 'Product access and download support', 5, 'download')
ON CONFLICT (slug) DO NOTHING;

-- Seed Homepage General FAQs
INSERT INTO faqs (category_id, question, answer, display_order, is_featured, is_active)
SELECT 
  (SELECT id FROM faq_categories WHERE slug = 'general'),
  question,
  answer,
  row_number,
  is_featured,
  TRUE
FROM (VALUES
  (1, 'What happens after I purchase a product?', 
   'After your purchase is confirmed, you''ll receive immediate access to download your product. All purchases are available in your account dashboard under ''My Downloads''. You''ll also receive a confirmation email with download links.', TRUE),
  
  (2, 'What is your refund policy?', 
   'Due to the nature of digital products, all sales are final. We encourage you to review product descriptions, previews, and sample content carefully before purchasing. If you experience technical issues accessing your purchase, our support team is here to help resolve them.', FALSE),
  
  (3, 'What''s included in the Premium subscription?', 
   'Premium subscribers get at least extra 10% off all purchases, exclusive access to AI Tools and premium-only products & bundles, early access to new releases, and priority customer support with 24-hour response times.', TRUE),
  
  (4, 'Can I cancel my subscription anytime?', 
   'Yes! You can cancel your subscription at any time from your account settings. You''ll continue to have access to all premium benefits until the end of your current billing period. Any products you''ve purchased remain yours forever.', FALSE),
  
  (5, 'Do purchased products receive updates?', 
   'Yes! All digital products include lifetime updates at no additional cost. When we improve or expand a product, you''ll receive the updated version automatically in your downloads section.', FALSE),
  
  (6, 'What payment methods do you accept?', 
   'We accept all major credit cards (Visa, Mastercard, American Express), PayPal, and Apple Pay through our secure payment processor. All transactions are encrypted and secure.', FALSE),
  
  (7, 'Can I share my purchases with my team?', 
   'Our individual licenses are for personal use. If you need team access, please check our bundle offerings or contact us for team/enterprise licensing options.', FALSE),
  
  (8, 'How do I get support if I need help?', 
   'You can reach our support team through the Contact page or by emailing contact@zeroheadache.co. Free users typically receive responses within 48-72 hours, while Premium subscribers get priority support with responses within 24 hours.', FALSE)
) AS v(row_number, question, answer, is_featured)
ON CONFLICT DO NOTHING;

-- Seed Pricing Page FAQs
INSERT INTO faqs (category_id, question, answer, display_order, is_featured, is_active)
SELECT 
  (SELECT id FROM faq_categories WHERE slug = 'billing'),
  question,
  answer,
  row_number,
  FALSE,
  TRUE
FROM (VALUES
  (1, 'Can I switch plans anytime?', 
   'Yes! You can upgrade or downgrade your plan at any time. When upgrading, you''ll be charged the prorated difference. When downgrading, the change takes effect at your next billing cycle.'),
  
  (2, 'What happens to my AI credits if I cancel?', 
   'Your AI credits remain available until the end of your current billing period. After that, any unused credits expire. We recommend using your credits before canceling.'),
  
  (3, 'Do store discounts apply to bundles?', 
   'Yes! Your subscriber discount applies to all products and bundles in our store, stacking with any existing promotions.'),
  
  (4, 'What are AI credits used for?', 
   'AI credits power our AI tools: Content Studio for marketing copy, Business Brain for strategic advice, and Document Analyzer. Each generation consumes 1 credit.'),
  
  (5, 'Is there a free trial?', 
   'We don''t offer a free trial, but you can browse our shop and use the AI Concierge chat for free. If you''re not satisfied, we offer a 14-day money-back guarantee on all subscriptions.')
) AS v(row_number, question, answer)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SECTION 29: ANNOUNCEMENT SYSTEM
-- ============================================================================

CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  priority VARCHAR(20) NOT NULL DEFAULT 'normal',
  is_active BOOLEAN DEFAULT true,
  is_pinned BOOLEAN DEFAULT false,
  target_audience VARCHAR(50) DEFAULT 'all',
  link VARCHAR(500),
  publish_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_by VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_category CHECK (category IN ('general', 'accounts', 'ai_tools', 'billing', 'updates', 'maintenance')),
  CONSTRAINT valid_priority CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  CONSTRAINT valid_audience CHECK (target_audience IN ('all', 'subscribers', 'premium'))
);

CREATE TABLE IF NOT EXISTS announcement_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id UUID NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(announcement_id, user_id)
);

CREATE TABLE IF NOT EXISTS announcement_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id UUID NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  user_email VARCHAR(255),
  user_name VARCHAR(255),
  content TEXT NOT NULL,
  is_read_by_admin BOOLEAN DEFAULT false,
  admin_response TEXT,
  responded_at TIMESTAMPTZ,
  responded_by VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_announcements_is_active ON announcements(is_active);
CREATE INDEX IF NOT EXISTS idx_announcements_category ON announcements(category);
CREATE INDEX IF NOT EXISTS idx_announcements_publish_at ON announcements(publish_at);
CREATE INDEX IF NOT EXISTS idx_announcements_priority ON announcements(priority);
CREATE INDEX IF NOT EXISTS idx_announcement_reads_user ON announcement_reads(user_id);
CREATE INDEX IF NOT EXISTS idx_announcement_reads_announcement ON announcement_reads(announcement_id);
CREATE INDEX IF NOT EXISTS idx_announcement_replies_announcement ON announcement_replies(announcement_id);
CREATE INDEX IF NOT EXISTS idx_announcement_replies_user ON announcement_replies(user_id);
CREATE INDEX IF NOT EXISTS idx_announcement_replies_unread ON announcement_replies(is_read_by_admin) WHERE is_read_by_admin = false;

-- Enable RLS
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_replies ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "public_read_active_announcements" ON announcements 
  FOR SELECT USING (is_active = true AND publish_at <= NOW() AND (expires_at IS NULL OR expires_at > NOW()));

CREATE POLICY "service_manage_announcements" ON announcements 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

CREATE POLICY "users_view_reads" ON announcement_reads 
  FOR SELECT USING (true);

CREATE POLICY "users_insert_own_reads" ON announcement_reads 
  FOR INSERT WITH CHECK (user_id = (SELECT auth.uid())::text);

CREATE POLICY "service_manage_reads" ON announcement_reads 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

CREATE POLICY "users_view_own_replies" ON announcement_replies 
  FOR SELECT USING (user_id = (SELECT auth.uid())::text);

CREATE POLICY "users_insert_own_replies" ON announcement_replies 
  FOR INSERT WITH CHECK (user_id = (SELECT auth.uid())::text);

CREATE POLICY "service_manage_replies" ON announcement_replies 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- ============================================================================
-- SECTION 30: AI CONTENT TYPES
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_content_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '✨',
  system_prompt TEXT,
  placeholder TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ai_content_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_read_active_content_types" ON ai_content_types 
  FOR SELECT USING (is_active = true);

CREATE POLICY "service_manage_content_types" ON ai_content_types 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- Seed default content types
INSERT INTO ai_content_types (key, label, icon, system_prompt, placeholder, display_order)
VALUES 
  ('social_post', 'Social Media Post', '📱', 
   'You are a social media marketing expert. Create engaging, shareable social media content that drives engagement and follows best practices for the platform. Include relevant hashtags where appropriate.',
   'What would you like to post about?', 1),
  ('email_subject', 'Email Subject Line', '📧',
   'You are an email marketing specialist. Create compelling, click-worthy email subject lines that improve open rates. Keep them concise, create urgency or curiosity, and avoid spam triggers.',
   'What is the email about?', 2),
  ('email_body', 'Email Body', '✉️',
   'You are an email copywriter. Write professional, engaging email content that drives action. Structure with a clear hook, value proposition, and call-to-action.',
   'What message do you want to convey?', 3),
  ('product_description', 'Product Description', '🛍️',
   'You are an e-commerce copywriter. Create compelling product descriptions that highlight benefits, features, and create desire. Focus on how the product solves customer problems.',
   'Describe your product...', 4),
  ('blog_intro', 'Blog Introduction', '📝',
   'You are a content strategist. Write captivating blog introductions that hook readers and set up the value they will get from reading. Use storytelling and curiosity gaps.',
   'What is your blog post about?', 5),
  ('ad_copy', 'Ad Copy', '📢',
   'You are a direct response copywriter. Create persuasive ad copy that grabs attention, creates desire, and drives clicks. Focus on benefits and include a clear CTA.',
   'What are you advertising?', 6),
  ('tagline', 'Tagline/Slogan', '💬',
   'You are a brand strategist. Create memorable, catchy taglines and slogans that capture brand essence. Keep them short, punchy, and memorable.',
   'Describe your brand or product...', 7),
  ('cta', 'Call to Action', '🎯',
   'You are a conversion optimization expert. Create compelling calls-to-action that drive clicks and conversions. Use action verbs and create urgency.',
   'What action do you want users to take?', 8),
  ('custom', 'Custom Prompt', '✨',
   'You are a versatile AI assistant. Help the user with their specific request. Be creative, helpful, and provide high-quality output.',
   'Enter your custom prompt...', 9)
ON CONFLICT (key) DO UPDATE SET
  label = EXCLUDED.label,
  icon = EXCLUDED.icon,
  system_prompt = COALESCE(ai_content_types.system_prompt, EXCLUDED.system_prompt),
  placeholder = COALESCE(ai_content_types.placeholder, EXCLUDED.placeholder),
  display_order = EXCLUDED.display_order,
  updated_at = NOW();

-- ============================================================================
-- SECTION 31: AI FEATURE CONFIG
-- ============================================================================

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

CREATE INDEX IF NOT EXISTS idx_ai_feature_config_key ON ai_feature_config(feature_key);

ALTER TABLE ai_feature_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_read_ai_feature_config" ON ai_feature_config 
  FOR SELECT USING (is_active = true);

CREATE POLICY "service_manage_ai_feature_config" ON ai_feature_config 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- Seed default feature config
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

-- ============================================================================
-- SECTION 32: AI SUPPORT LOGS
-- ============================================================================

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

CREATE INDEX IF NOT EXISTS idx_ai_support_logs_customer ON ai_support_logs(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_support_logs_created ON ai_support_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_support_logs_handoff ON ai_support_logs(needs_human_handoff);

ALTER TABLE ai_support_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_read_own_ai_support_logs" ON ai_support_logs 
  FOR SELECT USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid())::text));

CREATE POLICY "service_manage_ai_support_logs" ON ai_support_logs 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- ============================================================================
-- SECTION 33: ANALYTICS TABLE RLS
-- ============================================================================
-- page_views and web_vitals tables - requires validation-based INSERT policies

-- Ensure page_views and web_vitals have proper RLS with validation
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE web_vitals ENABLE ROW LEVEL SECURITY;

-- page_views: Anyone can insert with required fields
CREATE POLICY "public_insert_page_views" ON page_views 
  FOR INSERT WITH CHECK (page_id IS NOT NULL AND page_type IS NOT NULL);

CREATE POLICY "service_manage_page_views" ON page_views 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- web_vitals: Anyone can insert with required fields
CREATE POLICY "public_insert_web_vitals" ON web_vitals 
  FOR INSERT WITH CHECK (metric_name IS NOT NULL AND metric_value IS NOT NULL);

CREATE POLICY "service_manage_web_vitals" ON web_vitals 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');

-- ============================================================================
-- SCHEMA COMPLETE!
-- ============================================================================
-- This complete schema includes:
-- ✅ Core: Customers, Orders, Purchases
-- ✅ Products: Products, Bundles, Reviews
-- ✅ Blog: Posts, Authors, Categories
-- ✅ Email: Subscribers, Campaigns, Drip Sequences, Triggers
-- ✅ Affiliates: Program, Referrals, Commissions, Payouts
-- ✅ Subscriptions: Plans, Active Subscriptions, Events
-- ✅ Support Chat: Conversations, Messages, Attachments
-- ✅ Customer Segmentation: RFM Analysis, CLV, Segment Discounts
-- ✅ Search: Full-text Search, Fuzzy Search (pg_trgm)
-- ✅ Analytics: Product Views, Page Views, Web Vitals
-- ✅ Discounts: Discount Codes, Usage Tracking
-- ✅ Gifting: Gift Purchases, Redemption Workflow
-- ✅ Product Versioning: Version Management, Customer Versions
-- ✅ Reviews Gamification: Review Rewards
-- ✅ Download Rate Limiting: Download Attempts Tracking
-- ✅ Cross-sells/Upsells: Order Bumps, Post-Purchase Upsells
-- ✅ Marketing Popups: Email capture popups
-- ✅ AI Monetization: Credit system, transactions, generations
-- ✅ AI Features: Content Studio, Business Brain, Document Review
-- ✅ Prompt Library: Curated prompts with premium access control
-- ✅ FAQ System: Categories and FAQs with RLS
-- ✅ Announcements: Announcements, Reads, Replies
-- ✅ AI Content Types: Configurable content types for AI Studio
-- ✅ AI Feature Config: Credit costs per AI feature
-- ✅ AI Support Logs: Logging for AI support interactions
-- ============================================================================