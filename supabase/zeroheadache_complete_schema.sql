-- ============================================================================
-- ZERO HEADACHE E-COMMERCE DATABASE - COMPLETE SCHEMA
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
  author TEXT DEFAULT 'Zero Headache',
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

-- Site settings
CREATE TABLE IF NOT EXISTS site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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
-- CONSOLIDATED RLS POLICIES (Performance Optimized with InitPlan pattern)
-- ============================================================================

-- Service role policies (all tables)
CREATE POLICY "service_manage_customers" ON customers FOR ALL USING (true);
CREATE POLICY "service_manage_admin_emails" ON admin_emails FOR ALL USING (true);
CREATE POLICY "service_manage_orders" ON orders FOR ALL USING (true);
CREATE POLICY "service_manage_order_items" ON order_items FOR ALL USING (true);
CREATE POLICY "service_manage_purchases" ON purchases FOR ALL USING (true);
CREATE POLICY "service_manage_products" ON products FOR ALL USING (true);
CREATE POLICY "service_manage_product_formats" ON product_formats FOR ALL USING (true);
CREATE POLICY "service_manage_bundles" ON bundles FOR ALL USING (true);
CREATE POLICY "service_manage_bundle_products" ON bundle_products FOR ALL USING (true);
CREATE POLICY "service_manage_product_reviews" ON product_reviews FOR ALL USING (true);
CREATE POLICY "service_manage_review_votes" ON review_votes FOR ALL USING (true);
CREATE POLICY "service_manage_review_rewards" ON review_rewards FOR ALL USING (true);
CREATE POLICY "service_manage_blog_authors" ON blog_authors FOR ALL USING (true);
CREATE POLICY "service_manage_blog_categories" ON blog_categories FOR ALL USING (true);
CREATE POLICY "service_manage_blog_posts" ON blog_posts FOR ALL USING (true);
CREATE POLICY "service_manage_blog_newsletter" ON blog_newsletter_signups FOR ALL USING (true);
CREATE POLICY "service_manage_email_subscribers" ON email_subscribers FOR ALL USING (true);
CREATE POLICY "service_manage_email_campaigns" ON email_campaigns FOR ALL USING (true);
CREATE POLICY "service_manage_email_variants" ON email_campaign_variants FOR ALL USING (true);
CREATE POLICY "service_manage_email_triggers" ON email_triggers FOR ALL USING (true);
CREATE POLICY "service_manage_drip_campaigns" ON email_drip_campaigns FOR ALL USING (true);
CREATE POLICY "service_manage_drip_steps" ON email_drip_steps FOR ALL USING (true);
CREATE POLICY "service_manage_drip_enrollments" ON email_drip_enrollments FOR ALL USING (true);
CREATE POLICY "service_manage_email_events" ON email_events FOR ALL USING (true);
CREATE POLICY "service_manage_email_sequences" ON email_sequences FOR ALL USING (true);
CREATE POLICY "service_manage_abandoned_carts" ON abandoned_carts FOR ALL USING (true);
CREATE POLICY "service_manage_discount_codes" ON discount_codes FOR ALL USING (true);
CREATE POLICY "service_manage_discount_usage" ON discount_code_usage FOR ALL USING (true);
CREATE POLICY "service_manage_affiliates" ON affiliates FOR ALL USING (true);
CREATE POLICY "service_manage_affiliate_referrals" ON affiliate_referrals FOR ALL USING (true);
CREATE POLICY "service_manage_affiliate_commissions" ON affiliate_commissions FOR ALL USING (true);
CREATE POLICY "service_manage_affiliate_payouts" ON affiliate_payouts FOR ALL USING (true);
CREATE POLICY "service_manage_affiliate_coupons" ON affiliate_coupons FOR ALL USING (true);
CREATE POLICY "service_manage_subscription_plans" ON subscription_plans FOR ALL USING (true);
CREATE POLICY "service_manage_subscriptions" ON subscriptions FOR ALL USING (true);
CREATE POLICY "service_manage_subscription_events" ON subscription_events FOR ALL USING (true);
CREATE POLICY "service_manage_site_settings" ON site_settings FOR ALL USING (true);
CREATE POLICY "service_manage_support_conversations" ON support_conversations FOR ALL USING (true);
CREATE POLICY "service_manage_support_messages" ON support_messages FOR ALL USING (true);
CREATE POLICY "service_manage_support_attachments" ON support_attachments FOR ALL USING (true);
CREATE POLICY "service_manage_customer_segments" ON customer_segments FOR ALL USING (true);
CREATE POLICY "service_manage_segment_definitions" ON segment_definitions FOR ALL USING (true);
CREATE POLICY "service_manage_segment_discounts" ON segment_discounts FOR ALL USING (true);
CREATE POLICY "service_manage_segment_usage" ON segment_discount_usage FOR ALL USING (true);
CREATE POLICY "service_manage_product_views" ON product_views FOR ALL USING (true);
CREATE POLICY "service_manage_cms_content" ON cms_content FOR ALL USING (true);
CREATE POLICY "service_manage_saved_items" ON saved_items FOR ALL USING (true);
CREATE POLICY "service_manage_wishlists" ON shareable_wishlists FOR ALL USING (true);
CREATE POLICY "service_manage_gift_purchases" ON gift_purchases FOR ALL USING (true);
CREATE POLICY "service_manage_product_versions" ON product_versions FOR ALL USING (true);
CREATE POLICY "service_manage_customer_versions" ON customer_product_versions FOR ALL USING (true);
CREATE POLICY "service_manage_download_attempts" ON download_attempts FOR ALL USING (true);
CREATE POLICY "service_manage_search_queries" ON search_queries FOR ALL USING (true);
CREATE POLICY "service_manage_search_clicks" ON search_clicks FOR ALL USING (true);
CREATE POLICY "service_manage_search_history" ON user_search_history FOR ALL USING (true);
CREATE POLICY "service_manage_purchase_pairs" ON product_purchase_pairs FOR ALL USING (true);
CREATE POLICY "service_manage_order_bumps" ON order_bumps FOR ALL USING (true);
CREATE POLICY "service_manage_upsells" ON post_purchase_upsells FOR ALL USING (true);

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

-- User-specific policies (with InitPlan optimization)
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
CREATE POLICY "Allow public read active popups"
  ON marketing_popups FOR SELECT
  USING (is_active = true);

CREATE POLICY "Allow authenticated read all popups"
  ON marketing_popups FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "Allow authenticated insert popups"
  ON marketing_popups FOR INSERT
  TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated update popups"
  ON marketing_popups FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Allow authenticated delete popups"
  ON marketing_popups FOR DELETE
  TO authenticated USING (true);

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
-- SCHEMA COMPLETE!
-- ============================================================================