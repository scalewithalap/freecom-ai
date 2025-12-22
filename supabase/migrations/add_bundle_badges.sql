-- Add bestseller and is_subscriber_exclusive columns to bundles table
-- Run this migration in Supabase SQL Editor

ALTER TABLE bundles ADD COLUMN IF NOT EXISTS bestseller BOOLEAN DEFAULT FALSE;
ALTER TABLE bundles ADD COLUMN IF NOT EXISTS is_subscriber_exclusive BOOLEAN DEFAULT FALSE;

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_bundles_bestseller ON bundles(bestseller);
CREATE INDEX IF NOT EXISTS idx_bundles_subscriber_exclusive ON bundles(is_subscriber_exclusive);
