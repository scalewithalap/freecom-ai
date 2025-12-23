-- Product & Bundle Search Indexes and Recommendations Schema
-- Run this in Supabase SQL Editor

-- Ensure products search vector exists (may already exist from search_index.sql)
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_products_search ON products USING GIN(search_vector);

-- Add bundles search vector
ALTER TABLE bundles ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_bundles_search ON bundles USING GIN(search_vector);

-- Product purchase pairs for "frequently bought together" (future use)
CREATE TABLE IF NOT EXISTS product_purchase_pairs (
  product_a UUID REFERENCES products(id) ON DELETE CASCADE,
  product_b UUID REFERENCES products(id) ON DELETE CASCADE,
  purchase_count INTEGER DEFAULT 1,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (product_a, product_b)
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_purchase_pairs_a ON product_purchase_pairs(product_a);
CREATE INDEX IF NOT EXISTS idx_purchase_pairs_b ON product_purchase_pairs(product_b);

-- Function to record co-purchases (call from webhook after purchase)
CREATE OR REPLACE FUNCTION record_purchase_pairs(product_ids UUID[])
RETURNS void AS $$
DECLARE
  i INTEGER;
  j INTEGER;
BEGIN
  -- For each pair of products, increment their co-purchase count
  FOR i IN 1..array_length(product_ids, 1) LOOP
    FOR j IN (i+1)..array_length(product_ids, 1) LOOP
      INSERT INTO product_purchase_pairs (product_a, product_b, purchase_count, updated_at)
      VALUES (
        LEAST(product_ids[i], product_ids[j]),
        GREATEST(product_ids[i], product_ids[j]),
        1,
        NOW()
      )
      ON CONFLICT (product_a, product_b) DO UPDATE
      SET purchase_count = product_purchase_pairs.purchase_count + 1,
          updated_at = NOW();
    END LOOP;
  END LOOP;
END;
$$ LANGUAGE plpgsql;
