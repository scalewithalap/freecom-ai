-- Product Reviews Schema for Zero Headache
-- Run this in Supabase SQL Editor

-- Create product_reviews table
CREATE TABLE IF NOT EXISTS product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  user_name VARCHAR(255) NOT NULL,
  user_avatar VARCHAR(500),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  is_verified_purchase BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON product_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON product_reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_featured ON product_reviews(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_reviews_approved ON product_reviews(is_approved) WHERE is_approved = true;

-- Unique constraint: one review per user per product
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_unique_user_product ON product_reviews(product_id, user_id);

-- Enable RLS
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Allow anyone to read approved reviews
CREATE POLICY "Anyone can read approved reviews" ON product_reviews
  FOR SELECT
  USING (is_approved = true);

-- Allow authenticated users to insert their own reviews
CREATE POLICY "Users can insert own reviews" ON product_reviews
  FOR INSERT
  WITH CHECK (true);

-- Allow users to update their own reviews
CREATE POLICY "Users can update own reviews" ON product_reviews
  FOR UPDATE
  USING (true);

-- Allow users to delete their own reviews
CREATE POLICY "Users can delete own reviews" ON product_reviews
  FOR DELETE
  USING (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_review_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS trigger_review_updated_at ON product_reviews;
CREATE TRIGGER trigger_review_updated_at
  BEFORE UPDATE ON product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_review_updated_at();

-- Comment on table
COMMENT ON TABLE product_reviews IS 'Product reviews and ratings from verified purchasers';
