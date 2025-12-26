-- Download Limits Migration
-- Adds download tracking fields to the purchases table

-- Add download_count column to track number of downloads per purchase
ALTER TABLE purchases 
  ADD COLUMN IF NOT EXISTS download_count INTEGER DEFAULT 0;

-- Add download_limit column to allow configurable limits per purchase (null = unlimited)
ALTER TABLE purchases 
  ADD COLUMN IF NOT EXISTS download_limit INTEGER DEFAULT NULL;

-- Add last_download_ip for tracking the most recent download IP
ALTER TABLE purchases 
  ADD COLUMN IF NOT EXISTS last_download_ip TEXT;

-- Add download_ips array to track all unique IPs that have downloaded (for abuse prevention)
ALTER TABLE purchases 
  ADD COLUMN IF NOT EXISTS download_ips TEXT[] DEFAULT '{}';

-- Update products table to have a default download limit
ALTER TABLE products 
  ADD COLUMN IF NOT EXISTS default_download_limit INTEGER DEFAULT NULL;

-- Create index for efficient download limit queries
CREATE INDEX IF NOT EXISTS idx_purchases_download_count ON purchases(download_count);

-- Function to check if download is allowed
CREATE OR REPLACE FUNCTION is_download_allowed(purchase_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  p_count INTEGER;
  p_limit INTEGER;
BEGIN
  SELECT download_count, download_limit 
  INTO p_count, p_limit
  FROM purchases 
  WHERE id = purchase_id;
  
  -- If no limit set, always allow
  IF p_limit IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- Check if under limit
  RETURN p_count < p_limit;
END;
$$ LANGUAGE plpgsql;
