-- Full-Text Search Index for Products
-- Run this in your Supabase SQL Editor

-- Add search vector column (auto-generated from name and description)
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) STORED;

-- Create GIN index for fast full-text search
CREATE INDEX IF NOT EXISTS idx_products_search ON products USING GIN(search_vector);

-- Function to search products with ranking
CREATE OR REPLACE FUNCTION search_products(
  search_query TEXT,
  category_filter TEXT DEFAULT NULL,
  format_filter TEXT DEFAULT NULL,
  min_price DECIMAL DEFAULT NULL,
  max_price DECIMAL DEFAULT NULL,
  result_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  slug TEXT,
  name TEXT,
  description TEXT,
  short_description TEXT,
  price DECIMAL,
  original_price DECIMAL,
  category TEXT,
  category_label TEXT,
  format TEXT,
  format_label TEXT,
  image_url TEXT,
  featured BOOLEAN,
  bestseller BOOLEAN,
  specs JSONB,
  features JSONB,
  what_you_get JSONB,
  faq JSONB,
  download_url TEXT,
  created_at TIMESTAMPTZ,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.slug,
    p.name,
    p.description,
    p.short_description,
    p.price,
    p.original_price,
    p.category,
    p.category_label,
    p.format,
    p.format_label,
    p.image_url,
    p.featured,
    p.bestseller,
    p.specs,
    p.features,
    p.what_you_get,
    p.faq,
    p.download_url,
    p.created_at,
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
$$ LANGUAGE plpgsql;
