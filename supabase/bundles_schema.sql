-- Bundles Schema for Zero Headache
-- Run this in Supabase SQL Editor

-- ============================================
-- BUNDLES TABLE
-- ============================================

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
  is_active BOOLEAN DEFAULT TRUE,
  bonus_content TEXT,  -- E.g., "Private community access"
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- BUNDLE_PRODUCTS JUNCTION TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS bundle_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bundle_id UUID NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(bundle_id, product_id)
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_bundles_slug ON bundles(slug);
CREATE INDEX IF NOT EXISTS idx_bundles_active ON bundles(is_active);
CREATE INDEX IF NOT EXISTS idx_bundles_featured ON bundles(featured);
CREATE INDEX IF NOT EXISTS idx_bundle_products_bundle ON bundle_products(bundle_id);
CREATE INDEX IF NOT EXISTS idx_bundle_products_product ON bundle_products(product_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE bundles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_products ENABLE ROW LEVEL SECURITY;

-- Bundles: Public read for active, admin write
DROP POLICY IF EXISTS "Bundles are publicly readable" ON bundles;
CREATE POLICY "Bundles are publicly readable" ON bundles
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Service role can manage bundles" ON bundles;
CREATE POLICY "Service role can manage bundles" ON bundles
  FOR ALL USING (true);

-- Bundle Products: Public read, admin write
DROP POLICY IF EXISTS "Bundle products are publicly readable" ON bundle_products;
CREATE POLICY "Bundle products are publicly readable" ON bundle_products
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service role can manage bundle_products" ON bundle_products;
CREATE POLICY "Service role can manage bundle_products" ON bundle_products
  FOR ALL USING (true);

-- ============================================
-- UPDATE TRIGGER
-- ============================================

DROP TRIGGER IF EXISTS update_bundles_updated_at ON bundles;
CREATE TRIGGER update_bundles_updated_at
  BEFORE UPDATE ON bundles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- HELPER VIEW: Bundles with product details
-- ============================================

CREATE OR REPLACE VIEW bundles_with_products AS
SELECT 
  b.*,
  COALESCE(
    json_agg(
      json_build_object(
        'id', p.id,
        'name', p.name,
        'slug', p.slug,
        'price', p.price,
        'original_price', p.original_price,
        'image_url', p.image_url,
        'format_label', p.format_label
      ) ORDER BY bp.display_order
    ) FILTER (WHERE p.id IS NOT NULL),
    '[]'::json
  ) as products,
  COALESCE(SUM(COALESCE(p.original_price, p.price)), 0) as total_value,
  COUNT(p.id) as product_count
FROM bundles b
LEFT JOIN bundle_products bp ON b.id = bp.bundle_id
LEFT JOIN products p ON bp.product_id = p.id AND p.is_active = true
GROUP BY b.id;
