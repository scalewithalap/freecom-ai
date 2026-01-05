-- ============================================================================
-- FAQ SYSTEM MIGRATION
-- ============================================================================
-- Version: 1.0
-- Generated: 2026-01-05
-- 
-- Creates tables for FAQ management:
-- - faq_categories: Categories for organizing FAQs
-- - faqs: Individual FAQ entries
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
CREATE TRIGGER update_faq_categories_updated_at
  BEFORE UPDATE ON faq_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faqs_updated_at
  BEFORE UPDATE ON faqs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE faq_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for faq_categories

-- Public read access for anon and authenticated users (active categories only)
CREATE POLICY "Public can read active faq_categories"
  ON faq_categories 
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

-- Service role has full access (for admin API routes)
CREATE POLICY "Service role full access to faq_categories"
  ON faq_categories 
  FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

-- RLS Policies for faqs

-- Public read access for anon and authenticated users (active FAQs only)
CREATE POLICY "Public can read active faqs"
  ON faqs 
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

-- Service role has full access (for admin API routes)
CREATE POLICY "Service role full access to faqs"
  ON faqs 
  FOR ALL
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

-- Insert default categories
INSERT INTO faq_categories (name, slug, description, display_order, icon) VALUES
  ('General', 'general', 'General questions about our platform', 1, 'info'),
  ('Accounts', 'accounts', 'Account management and login issues', 2, 'user'),
  ('Billing & Payments', 'billing', 'Payment methods, invoices, and refunds', 3, 'credit-card'),
  ('AI Tools', 'ai-tools', 'Questions about our AI-powered features', 4, 'sparkles'),
  ('Products & Downloads', 'products', 'Product access and download support', 5, 'download')
ON CONFLICT (slug) DO NOTHING;
