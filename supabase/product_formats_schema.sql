-- Product Formats Table Schema
-- Run this in Supabase SQL Editor

-- ============================================
-- PRODUCT FORMATS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS product_formats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_product_formats_slug ON product_formats(slug);
CREATE INDEX IF NOT EXISTS idx_product_formats_active ON product_formats(is_active);

-- Enable RLS
ALTER TABLE product_formats ENABLE ROW LEVEL SECURITY;

-- Public read policy
DROP POLICY IF EXISTS "Product formats are publicly readable" ON product_formats;
CREATE POLICY "Product formats are publicly readable" ON product_formats
  FOR SELECT USING (is_active = true);

-- Service role can manage
DROP POLICY IF EXISTS "Service role can manage product_formats" ON product_formats;
CREATE POLICY "Service role can manage product_formats" ON product_formats
  FOR ALL USING (true);

-- Update trigger
DROP TRIGGER IF EXISTS update_product_formats_updated_at ON product_formats;
CREATE TRIGGER update_product_formats_updated_at
  BEFORE UPDATE ON product_formats
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- REMOVE CHECK CONSTRAINTS FROM PRODUCTS
-- ============================================

-- Remove the category check constraint
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;

-- Remove the format check constraint  
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_format_check;

-- ============================================
-- SEED DEFAULT FORMATS
-- ============================================

INSERT INTO product_formats (name, slug, description, is_active) VALUES
  ('E-Book', 'ebook', 'Digital book in PDF format', true),
  ('Notion Template', 'notion', 'Ready-to-use Notion template', true),
  ('Prompt Pack', 'prompt-pack', 'Collection of AI prompts', true),
  ('Course', 'course', 'Video or text-based course', true),
  ('Templates', 'templates', 'Document or design templates', true),
  ('Bundle', 'bundle', 'Collection of multiple products', true)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- SEED DEFAULT CATEGORIES (if not exists)
-- ============================================

INSERT INTO categories (name, slug, description, is_active) VALUES
  ('Business & Startups', 'business', 'Resources for entrepreneurs and business owners', true),
  ('Mindset & Productivity', 'mindset', 'Personal development and productivity tools', true),
  ('AI & Technology', 'ai', 'AI tools, prompts, and tech resources', true),
  ('Productivity', 'productivity', 'Time management and efficiency tools', true),
  ('Bundle', 'bundle', 'Product bundles and collections', true)
ON CONFLICT (slug) DO NOTHING;
