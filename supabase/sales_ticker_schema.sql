-- Sales Ticker Schema
-- Run this in Supabase SQL Editor

-- Table to store fake sales ticker notifications for social proof
CREATE TABLE IF NOT EXISTS sales_ticker (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location TEXT NOT NULL, -- e.g., "London", "New York", "Sydney"
  product_name TEXT NOT NULL, -- Product name to display
  is_fake BOOLEAN DEFAULT true, -- true = admin-created, false = real order
  is_active BOOLEAN DEFAULT true, -- Can be disabled without deleting
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Global settings for the sales ticker
CREATE TABLE IF NOT EXISTS sales_ticker_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled BOOLEAN DEFAULT true, -- Global on/off toggle
  show_real_orders BOOLEAN DEFAULT true, -- Include real recent orders
  show_fake_orders BOOLEAN DEFAULT true, -- Include fake (admin-created) entries
  interval_seconds INTEGER DEFAULT 6, -- Time between notifications (3-30)
  display_duration_seconds INTEGER DEFAULT 4, -- How long each notification shows (2-10)
  position TEXT DEFAULT 'bottom-left', -- 'bottom-left', 'bottom-right', 'top-left', 'top-right'
  animation_style TEXT DEFAULT 'slide', -- 'slide', 'fade', 'bounce'
  max_notifications_per_session INTEGER DEFAULT 20, -- Limit per user session (0 = unlimited)
  hide_on_mobile BOOLEAN DEFAULT false, -- Hide ticker on mobile devices
  hide_on_product_page BOOLEAN DEFAULT false, -- Hide when user is viewing a product
  custom_message_template TEXT, -- Custom template: "{location} just purchased {product}"
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default settings
INSERT INTO sales_ticker_settings (
  enabled, 
  show_real_orders, 
  show_fake_orders, 
  interval_seconds,
  display_duration_seconds,
  position,
  animation_style,
  max_notifications_per_session,
  hide_on_mobile,
  hide_on_product_page
)
VALUES (true, true, true, 6, 4, 'bottom-left', 'slide', 20, false, false)
ON CONFLICT DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sales_ticker_active ON sales_ticker(is_active);
CREATE INDEX IF NOT EXISTS idx_sales_ticker_created ON sales_ticker(created_at);

-- Enable RLS
ALTER TABLE sales_ticker ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_ticker_settings ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Service role can manage sales_ticker" ON sales_ticker;
CREATE POLICY "Service role can manage sales_ticker" ON sales_ticker
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Sales ticker is publicly readable" ON sales_ticker;
CREATE POLICY "Sales ticker is publicly readable" ON sales_ticker
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Service role can manage sales_ticker_settings" ON sales_ticker_settings;
CREATE POLICY "Service role can manage sales_ticker_settings" ON sales_ticker_settings
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Sales ticker settings is publicly readable" ON sales_ticker_settings;
CREATE POLICY "Sales ticker settings is publicly readable" ON sales_ticker_settings
  FOR SELECT USING (true);

-- Migration for existing tables (run if tables already exist):
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS display_duration_seconds INTEGER DEFAULT 4;
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS position TEXT DEFAULT 'bottom-left';
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS animation_style TEXT DEFAULT 'slide';
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS max_notifications_per_session INTEGER DEFAULT 20;
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS hide_on_mobile BOOLEAN DEFAULT false;
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS hide_on_product_page BOOLEAN DEFAULT false;
-- ALTER TABLE sales_ticker_settings ADD COLUMN IF NOT EXISTS custom_message_template TEXT;

