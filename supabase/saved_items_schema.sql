-- Saved Items (Wishlist) Schema for Zero Headache
-- Run this in your Supabase SQL Editor

-- Saved items table (wishlist for logged-in users)
CREATE TABLE IF NOT EXISTS saved_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(customer_id, product_id)
);

-- Index for faster queries by customer
CREATE INDEX IF NOT EXISTS idx_saved_items_customer_id ON saved_items(customer_id);
CREATE INDEX IF NOT EXISTS idx_saved_items_product_id ON saved_items(product_id);

-- Row Level Security
ALTER TABLE saved_items ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own saved items (via API with service role)
-- Service role bypasses RLS, so no additional policies needed for API access
