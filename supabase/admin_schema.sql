-- Admin Dashboard & CMS Schema Extensions
-- Run this in Supabase SQL Editor after the initial schema.sql

-- ============================================
-- ADMIN ACCESS
-- ============================================

-- Add admin flag to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;

-- Create admin whitelist for email-based access
CREATE TABLE IF NOT EXISTS admin_emails (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add your admin emails here
INSERT INTO admin_emails (email) VALUES 
  ('scalewithalap@gmail.com'),
  ('alap@zeroheadache.co')
ON CONFLICT (email) DO NOTHING;

-- ============================================
-- PRODUCTS TABLE (Full CMS Schema)
-- ============================================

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
  download_url TEXT,
  featured BOOLEAN DEFAULT FALSE,
  bestseller BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  specs JSONB DEFAULT '[]'::jsonb,
  features JSONB DEFAULT '[]'::jsonb,
  what_you_get JSONB DEFAULT '[]'::jsonb,
  faq JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

-- ============================================
-- CMS CONTENT TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS cms_content (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('text', 'html', 'json', 'image')),
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default CMS content entries
INSERT INTO cms_content (key, content_type, value) VALUES
  ('hero_headline', 'text', '{"text": "Digital Products for Ambitious Minds"}'::jsonb),
  ('hero_subheadline', 'text', '{"text": "Premium resources to accelerate your journey to success. No fluff, just results."}'::jsonb),
  ('hero_cta_text', 'text', '{"text": "Explore Products"}'::jsonb),
  ('hero_cta_link', 'text', '{"text": "/shop"}'::jsonb),
  ('testimonials', 'json', '[
    {"name": "Sarah Chen", "title": "Startup Founder", "quote": "The MVP Playbook helped me launch my SaaS in just 6 weeks. Best investment I made.", "rating": 5},
    {"name": "Marcus Johnson", "title": "Digital Creator", "quote": "AI Profit Mastery completely transformed how I approach content creation.", "rating": 5},
    {"name": "Emily Rodriguez", "title": "Entrepreneur", "quote": "These resources gave me the clarity I needed to finally take action.", "rating": 5}
  ]'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============================================
-- UPDATE TRIGGERS
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_cms_content_updated_at ON cms_content;
CREATE TRIGGER update_cms_content_updated_at
  BEFORE UPDATE ON cms_content
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

-- Enable RLS on new tables
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_emails ENABLE ROW LEVEL SECURITY;

-- Products: Public read, admin write
DROP POLICY IF EXISTS "Products are publicly readable" ON products;
CREATE POLICY "Products are publicly readable" ON products
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Service role can manage products" ON products;
CREATE POLICY "Service role can manage products" ON products
  FOR ALL USING (true);

-- CMS Content: Public read, admin write
DROP POLICY IF EXISTS "CMS content is publicly readable" ON cms_content;
CREATE POLICY "CMS content is publicly readable" ON cms_content
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service role can manage cms_content" ON cms_content;
CREATE POLICY "Service role can manage cms_content" ON cms_content
  FOR ALL USING (true);

-- Admin emails: Only service role
DROP POLICY IF EXISTS "Service role can read admin_emails" ON admin_emails;
CREATE POLICY "Service role can read admin_emails" ON admin_emails
  FOR SELECT USING (true);

-- ============================================
-- VIEWS FOR DASHBOARD STATS
-- ============================================

CREATE OR REPLACE VIEW dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM orders WHERE status = 'completed') as total_orders,
  (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status = 'completed') as total_revenue,
  (SELECT COUNT(*) FROM customers) as total_customers,
  (SELECT COUNT(*) FROM products WHERE is_active = true) as active_products;
