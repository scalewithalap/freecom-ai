-- Advanced Search Enhancements Schema
-- Run this in Supabase SQL Editor

-- ============================================
-- ENABLE pg_trgm EXTENSION FOR FUZZY SEARCH
-- ============================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ============================================
-- SEARCH QUERIES TABLE (Analytics)
-- ============================================

CREATE TABLE IF NOT EXISTS search_queries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  query TEXT NOT NULL,
  query_normalized TEXT NOT NULL, -- lowercase, trimmed
  user_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  session_id TEXT, -- For anonymous users
  results_count INTEGER DEFAULT 0,
  is_zero_result BOOLEAN DEFAULT FALSE,
  filters JSONB DEFAULT '{}', -- Applied filters
  source TEXT DEFAULT 'search_page', -- 'search_page', 'header', 'autocomplete'
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for analytics queries
CREATE INDEX IF NOT EXISTS idx_search_queries_query ON search_queries(query_normalized);
CREATE INDEX IF NOT EXISTS idx_search_queries_user ON search_queries(user_id);
CREATE INDEX IF NOT EXISTS idx_search_queries_created ON search_queries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_search_queries_zero_result ON search_queries(is_zero_result) WHERE is_zero_result = true;

-- Enable RLS
ALTER TABLE search_queries ENABLE ROW LEVEL SECURITY;

-- Service role can manage all
DROP POLICY IF EXISTS "Service role can manage search_queries" ON search_queries;
CREATE POLICY "Service role can manage search_queries" ON search_queries
  FOR ALL USING (true);

-- ============================================
-- SEARCH CLICKS TABLE (CTR Analytics)
-- ============================================

CREATE TABLE IF NOT EXISTS search_clicks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  search_query_id UUID REFERENCES search_queries(id) ON DELETE CASCADE,
  query TEXT NOT NULL, -- Store query directly for easier analysis
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  bundle_id UUID REFERENCES bundles(id) ON DELETE CASCADE,
  result_position INTEGER, -- Position in results where clicked
  user_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  clicked_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT check_product_or_bundle CHECK (
    (product_id IS NOT NULL AND bundle_id IS NULL) OR
    (product_id IS NULL AND bundle_id IS NOT NULL)
  )
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_search_clicks_query ON search_clicks(search_query_id);
CREATE INDEX IF NOT EXISTS idx_search_clicks_product ON search_clicks(product_id);
CREATE INDEX IF NOT EXISTS idx_search_clicks_clicked ON search_clicks(clicked_at DESC);

-- Enable RLS
ALTER TABLE search_clicks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role can manage search_clicks" ON search_clicks;
CREATE POLICY "Service role can manage search_clicks" ON search_clicks
  FOR ALL USING (true);

-- ============================================
-- USER SEARCH HISTORY (Personalization)
-- ============================================

CREATE TABLE IF NOT EXISTS user_search_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  
  -- Search history
  recent_queries TEXT[] DEFAULT '{}',
  
  -- View/interaction history for preference learning
  viewed_categories TEXT[] DEFAULT '{}',
  viewed_formats TEXT[] DEFAULT '{}',
  viewed_product_ids UUID[] DEFAULT '{}',
  purchased_categories TEXT[] DEFAULT '{}',
  
  -- Calculated preferences
  preferred_categories JSONB DEFAULT '{}', -- { "category": weight }
  preferred_formats JSONB DEFAULT '{}',
  preferred_price_range JSONB DEFAULT '{}', -- { "min": X, "max": Y }
  
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_search_history_user ON user_search_history(user_id);

-- Enable RLS
ALTER TABLE user_search_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role can manage user_search_history" ON user_search_history;
CREATE POLICY "Service role can manage user_search_history" ON user_search_history
  FOR ALL USING (true);

-- Users can view their own history
DROP POLICY IF EXISTS "Users can view own search history" ON user_search_history;
CREATE POLICY "Users can view own search history" ON user_search_history
  FOR SELECT USING (auth.uid()::text IN (
    SELECT clerk_id FROM customers WHERE id = user_search_history.user_id
  ));

-- ============================================
-- TRIGRAM INDEXES FOR FUZZY SEARCH
-- ============================================

-- Create trigram indexes on products for fuzzy matching
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING GIN(name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_short_desc_trgm ON products USING GIN(short_description gin_trgm_ops);

-- Same for bundles
CREATE INDEX IF NOT EXISTS idx_bundles_name_trgm ON bundles USING GIN(name gin_trgm_ops);

-- ============================================
-- FUZZY SEARCH FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION fuzzy_search_products(
  search_query TEXT,
  category_filter TEXT DEFAULT NULL,
  format_filter TEXT DEFAULT NULL,
  min_price DECIMAL DEFAULT NULL,
  max_price DECIMAL DEFAULT NULL,
  user_preferred_categories TEXT[] DEFAULT NULL,
  result_limit INTEGER DEFAULT 50,
  similarity_threshold REAL DEFAULT 0.1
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
  relevance_score REAL,
  match_type TEXT
) AS $$
DECLARE
  normalized_query TEXT;
BEGIN
  normalized_query := lower(trim(search_query));
  
  RETURN QUERY
  WITH scored_products AS (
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
      -- Calculate combined relevance score
      (
        -- Full-text search score (weighted highest)
        CASE WHEN search_query IS NOT NULL AND search_query != '' 
          THEN ts_rank(p.search_vector, plainto_tsquery('english', search_query)) * 10
          ELSE 0 
        END +
        -- Trigram similarity for fuzzy matching
        CASE WHEN normalized_query != '' 
          THEN (similarity(lower(p.name), normalized_query) * 5)
          ELSE 0 
        END +
        CASE WHEN normalized_query != ''
          THEN (similarity(lower(COALESCE(p.short_description, '')), normalized_query) * 2)
          ELSE 0 
        END +
        -- Boost for featured/bestseller
        CASE WHEN p.featured THEN 0.5 ELSE 0 END +
        CASE WHEN p.bestseller THEN 0.3 ELSE 0 END +
        -- Personalization boost for preferred categories
        CASE WHEN user_preferred_categories IS NOT NULL AND p.category = ANY(user_preferred_categories) 
          THEN 1.0 
          ELSE 0 
        END
      ) AS relevance_score,
      -- Determine match type
      CASE 
        WHEN search_query IS NOT NULL AND search_query != '' AND p.search_vector @@ plainto_tsquery('english', search_query) THEN 'exact'
        WHEN normalized_query != '' AND similarity(lower(p.name), normalized_query) > similarity_threshold THEN 'fuzzy'
        WHEN normalized_query != '' AND similarity(lower(COALESCE(p.short_description, '')), normalized_query) > similarity_threshold THEN 'fuzzy'
        ELSE 'filter'
      END AS match_type
    FROM products p
    WHERE 
      p.is_active = true
      -- Apply search condition (exact OR fuzzy)
      AND (
        search_query IS NULL 
        OR search_query = '' 
        OR p.search_vector @@ plainto_tsquery('english', search_query)
        OR similarity(lower(p.name), normalized_query) > similarity_threshold
        OR similarity(lower(COALESCE(p.short_description, '')), normalized_query) > similarity_threshold
      )
      -- Apply filters
      AND (category_filter IS NULL OR category_filter = 'all' OR p.category = category_filter)
      AND (format_filter IS NULL OR format_filter = 'all' OR p.format = format_filter)
      AND (min_price IS NULL OR p.price >= min_price)
      AND (max_price IS NULL OR p.price <= max_price)
  )
  SELECT * FROM scored_products
  ORDER BY relevance_score DESC, created_at DESC
  LIMIT result_limit;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- GET POPULAR SEARCHES FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION get_popular_searches(
  time_range_days INTEGER DEFAULT 30,
  result_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  query TEXT,
  search_count BIGINT,
  click_count BIGINT,
  avg_results NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sq.query_normalized AS query,
    COUNT(*)::BIGINT AS search_count,
    COALESCE(COUNT(sc.id)::BIGINT, 0) AS click_count,
    ROUND(AVG(sq.results_count)::NUMERIC, 1) AS avg_results
  FROM search_queries sq
  LEFT JOIN search_clicks sc ON sc.search_query_id = sq.id
  WHERE 
    sq.created_at > NOW() - (time_range_days || ' days')::INTERVAL
    AND sq.results_count > 0 -- Exclude zero-result searches
    AND LENGTH(sq.query_normalized) > 2 -- Exclude very short queries
  GROUP BY sq.query_normalized
  ORDER BY COUNT(*) DESC
  LIMIT result_limit;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- GET ZERO-RESULT SEARCHES FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION get_zero_result_searches(
  time_range_days INTEGER DEFAULT 30,
  result_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  query TEXT,
  search_count BIGINT,
  last_searched_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sq.query_normalized AS query,
    COUNT(*)::BIGINT AS search_count,
    MAX(sq.created_at) AS last_searched_at
  FROM search_queries sq
  WHERE 
    sq.is_zero_result = true
    AND sq.created_at > NOW() - (time_range_days || ' days')::INTERVAL
    AND LENGTH(sq.query_normalized) > 2
  GROUP BY sq.query_normalized
  ORDER BY COUNT(*) DESC
  LIMIT result_limit;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- GET FACET COUNTS FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION get_search_facets(
  search_query TEXT DEFAULT NULL,
  category_filter TEXT DEFAULT NULL,
  format_filter TEXT DEFAULT NULL,
  min_price DECIMAL DEFAULT NULL,
  max_price DECIMAL DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
  normalized_query TEXT;
BEGIN
  normalized_query := lower(trim(COALESCE(search_query, '')));
  
  WITH base_products AS (
    SELECT p.*
    FROM products p
    WHERE 
      p.is_active = true
      AND (
        normalized_query = ''
        OR p.search_vector @@ plainto_tsquery('english', search_query)
        OR similarity(lower(p.name), normalized_query) > 0.1
      )
      AND (min_price IS NULL OR p.price >= min_price)
      AND (max_price IS NULL OR p.price <= max_price)
  ),
  category_facets AS (
    SELECT 
      p.category AS value,
      p.category_label AS label,
      COUNT(*) AS count
    FROM base_products p
    WHERE (format_filter IS NULL OR format_filter = 'all' OR p.format = format_filter)
    GROUP BY p.category, p.category_label
    ORDER BY COUNT(*) DESC
  ),
  format_facets AS (
    SELECT 
      p.format AS value,
      p.format_label AS label,
      COUNT(*) AS count
    FROM base_products p
    WHERE (category_filter IS NULL OR category_filter = 'all' OR p.category = category_filter)
    GROUP BY p.format, p.format_label
    ORDER BY COUNT(*) DESC
  ),
  price_stats AS (
    SELECT 
      MIN(p.price) AS min_price,
      MAX(p.price) AS max_price,
      PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY p.price) AS p25,
      PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY p.price) AS median,
      PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY p.price) AS p75
    FROM base_products p
    WHERE (category_filter IS NULL OR category_filter = 'all' OR p.category = category_filter)
      AND (format_filter IS NULL OR format_filter = 'all' OR p.format = format_filter)
  )
  SELECT jsonb_build_object(
    'categories', (SELECT COALESCE(jsonb_agg(jsonb_build_object('value', value, 'label', label, 'count', count)), '[]'::jsonb) FROM category_facets),
    'formats', (SELECT COALESCE(jsonb_agg(jsonb_build_object('value', value, 'label', label, 'count', count)), '[]'::jsonb) FROM format_facets),
    'price', (SELECT jsonb_build_object('min', min_price, 'max', max_price, 'median', median) FROM price_stats)
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;
