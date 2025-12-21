-- Product Views Tracking Schema
-- Run this in Supabase SQL Editor

-- Table to track product page views for analytics
CREATE TABLE IF NOT EXISTS product_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  session_id TEXT, -- Anonymous session to avoid counting refreshes
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster aggregation queries
CREATE INDEX IF NOT EXISTS idx_product_views_product_id ON product_views(product_id);
CREATE INDEX IF NOT EXISTS idx_product_views_created_at ON product_views(created_at);
CREATE INDEX IF NOT EXISTS idx_product_views_session ON product_views(session_id);

-- Enable RLS
ALTER TABLE product_views ENABLE ROW LEVEL SECURITY;

-- Allow inserts from service role (API routes)
DROP POLICY IF EXISTS "Service role can manage product_views" ON product_views;
CREATE POLICY "Service role can manage product_views" ON product_views
  FOR ALL USING (true);
