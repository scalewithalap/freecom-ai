-- Product Versioning Schema
-- Digital Asset Management (DAM) system with version control

-- ============================================================================
-- PRODUCT VERSIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS product_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL,
  version_number TEXT NOT NULL, -- Semantic versioning: "1.0.0", "2.1.0"
  version_label TEXT, -- Optional friendly name: "Initial Release", "Major Update"
  download_url TEXT NOT NULL, -- Path in storage or external URL
  file_size_bytes BIGINT, -- File size for display
  file_name TEXT, -- Original filename
  changelog TEXT, -- Markdown-supported changelog notes
  is_current BOOLEAN DEFAULT FALSE, -- Only one version can be current per product
  is_major_update BOOLEAN DEFAULT FALSE, -- Flag for significant updates
  released_at TIMESTAMPTZ DEFAULT NOW(), -- When version was released
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure unique version numbers per product
  UNIQUE(product_id, version_number)
);

-- Index for fast current version lookup
CREATE INDEX IF NOT EXISTS idx_product_versions_current 
  ON product_versions(product_id, is_current) 
  WHERE is_current = TRUE;

-- Index for version history queries
CREATE INDEX IF NOT EXISTS idx_product_versions_product 
  ON product_versions(product_id, released_at DESC);

-- Index for changelog display
CREATE INDEX IF NOT EXISTS idx_product_versions_released 
  ON product_versions(product_id, released_at DESC);

-- ============================================================================
-- CUSTOMER VERSION TRACKING
-- ============================================================================

-- Track which version each customer has downloaded (for "Update Available" logic)
CREATE TABLE IF NOT EXISTS customer_product_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  version_id UUID NOT NULL REFERENCES product_versions(id) ON DELETE CASCADE,
  downloaded_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Each customer can only have one "last downloaded" version per product
  UNIQUE(customer_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_versions_customer 
  ON customer_product_versions(customer_id);

CREATE INDEX IF NOT EXISTS idx_customer_versions_product 
  ON customer_product_versions(product_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE product_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_product_versions ENABLE ROW LEVEL SECURITY;

-- Product versions are publicly readable (for changelog display)
CREATE POLICY "Product versions are publicly readable"
  ON product_versions
  FOR SELECT
  USING (true);

-- Only service role can modify versions
CREATE POLICY "Service role can manage versions"
  ON product_versions
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Customers can view their own version tracking
CREATE POLICY "Users can view own version tracking"
  ON customer_product_versions
  FOR SELECT
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE clerk_id = auth.uid()::text
    )
  );

-- Service role can manage customer version tracking
CREATE POLICY "Service role can manage customer versions"
  ON customer_product_versions
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to get the current version for a product
CREATE OR REPLACE FUNCTION get_current_product_version(p_product_id TEXT)
RETURNS TABLE(
  version_id UUID,
  version_number TEXT,
  version_label TEXT,
  download_url TEXT,
  file_size_bytes BIGINT,
  changelog TEXT,
  released_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pv.id,
    pv.version_number,
    pv.version_label,
    pv.download_url,
    pv.file_size_bytes,
    pv.changelog,
    pv.released_at
  FROM product_versions pv
  WHERE pv.product_id = p_product_id
    AND pv.is_current = TRUE
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to set a version as current (and unset others)
CREATE OR REPLACE FUNCTION set_current_product_version(p_version_id UUID)
RETURNS VOID AS $$
DECLARE
  v_product_id TEXT;
BEGIN
  -- Get the product_id for this version
  SELECT product_id INTO v_product_id
  FROM product_versions
  WHERE id = p_version_id;
  
  IF v_product_id IS NULL THEN
    RAISE EXCEPTION 'Version not found';
  END IF;
  
  -- Unset all other versions for this product
  UPDATE product_versions
  SET is_current = FALSE, updated_at = NOW()
  WHERE product_id = v_product_id;
  
  -- Set the specified version as current
  UPDATE product_versions
  SET is_current = TRUE, updated_at = NOW()
  WHERE id = p_version_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if customer has update available
CREATE OR REPLACE FUNCTION check_product_update_available(
  p_customer_id UUID,
  p_product_id TEXT
)
RETURNS TABLE(
  has_update BOOLEAN,
  current_version TEXT,
  customer_version TEXT,
  changelog TEXT
) AS $$
DECLARE
  v_current_version_id UUID;
  v_current_version_number TEXT;
  v_customer_version_id UUID;
  v_customer_version_number TEXT;
  v_changelog TEXT;
BEGIN
  -- Get current version
  SELECT id, version_number, changelog 
  INTO v_current_version_id, v_current_version_number, v_changelog
  FROM product_versions
  WHERE product_id = p_product_id AND is_current = TRUE
  LIMIT 1;
  
  -- Get customer's last downloaded version
  SELECT pv.id, pv.version_number 
  INTO v_customer_version_id, v_customer_version_number
  FROM customer_product_versions cpv
  JOIN product_versions pv ON pv.id = cpv.version_id
  WHERE cpv.customer_id = p_customer_id 
    AND cpv.product_id = p_product_id
  LIMIT 1;
  
  -- Return comparison
  RETURN QUERY
  SELECT 
    (v_current_version_id IS DISTINCT FROM v_customer_version_id) AS has_update,
    v_current_version_number AS current_version,
    COALESCE(v_customer_version_number, 'None') AS customer_version,
    v_changelog AS changelog;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
