-- Download attempts tracking for rate limiting
-- Implements 12 downloads per 24-hour rolling window per user

-- Create download_attempts table
CREATE TABLE IF NOT EXISTS download_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  downloaded_at TIMESTAMPTZ DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT
);

-- Index for efficient rate limit queries (customer + time-based)
CREATE INDEX IF NOT EXISTS idx_download_attempts_customer_time 
  ON download_attempts(customer_id, downloaded_at DESC);

-- Index for product-specific queries
CREATE INDEX IF NOT EXISTS idx_download_attempts_product 
  ON download_attempts(product_id, downloaded_at DESC);

-- Enable RLS
ALTER TABLE download_attempts ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own download attempts
CREATE POLICY "Users can view own download attempts"
  ON download_attempts
  FOR SELECT
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE clerk_id = auth.uid()::text
    )
  );

-- Policy: Allow insert from authenticated users (handled by API)
CREATE POLICY "Allow insert from service role"
  ON download_attempts
  FOR INSERT
  WITH CHECK (true);

-- Function to get download count in last 24 hours
CREATE OR REPLACE FUNCTION get_download_count_24h(p_customer_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM download_attempts
    WHERE customer_id = p_customer_id
      AND downloaded_at > NOW() - INTERVAL '24 hours'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get next available download time
CREATE OR REPLACE FUNCTION get_next_download_available(p_customer_id UUID, p_limit INTEGER DEFAULT 12)
RETURNS TIMESTAMPTZ AS $$
DECLARE
  oldest_in_window TIMESTAMPTZ;
BEGIN
  -- Get the oldest download in the current 24-hour window
  SELECT downloaded_at INTO oldest_in_window
  FROM download_attempts
  WHERE customer_id = p_customer_id
    AND downloaded_at > NOW() - INTERVAL '24 hours'
  ORDER BY downloaded_at ASC
  LIMIT 1;
  
  IF oldest_in_window IS NULL THEN
    RETURN NOW(); -- No downloads in window, available now
  END IF;
  
  -- If at limit, return when oldest expires (24h after oldest)
  IF (SELECT COUNT(*) FROM download_attempts 
      WHERE customer_id = p_customer_id 
      AND downloaded_at > NOW() - INTERVAL '24 hours') >= p_limit THEN
    RETURN oldest_in_window + INTERVAL '24 hours';
  END IF;
  
  RETURN NOW(); -- Under limit, available now
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
