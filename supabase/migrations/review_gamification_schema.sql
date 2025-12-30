-- Review Gamification Schema
-- Rewards verified purchasers with discount codes for leaving reviews

-- ============================================================================
-- REVIEW REWARDS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS review_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  review_id UUID NOT NULL, -- Reference to the review that earned this reward
  product_id TEXT NOT NULL,
  
  -- Discount code details
  discount_code TEXT NOT NULL UNIQUE,
  discount_percent INTEGER DEFAULT 10, -- 10% discount
  discount_amount DECIMAL(10, 2), -- Alternative: fixed dollar amount
  
  -- Usage tracking
  is_used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMPTZ,
  used_on_order_id UUID, -- Order where this was applied
  
  -- Validity
  expires_at TIMESTAMPTZ, -- Optional expiration
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_review_rewards_customer 
  ON review_rewards(customer_id, is_used);

CREATE INDEX IF NOT EXISTS idx_review_rewards_code 
  ON review_rewards(discount_code) 
  WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_review_rewards_review 
  ON review_rewards(review_id);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE review_rewards ENABLE ROW LEVEL SECURITY;

-- Customers can view their own rewards
CREATE POLICY "Users can view own review rewards"
  ON review_rewards
  FOR SELECT
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE clerk_id = auth.uid()::text
    )
  );

-- Service role can manage all rewards
CREATE POLICY "Service role can manage review rewards"
  ON review_rewards
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to generate a unique review reward code
CREATE OR REPLACE FUNCTION generate_review_reward_code()
RETURNS TEXT AS $$
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate code: REVIEW-XXXXXX (6 random alphanumeric chars)
    new_code := 'REVIEW-' || upper(substring(md5(random()::text) from 1 for 6));
    
    -- Check if code already exists
    SELECT EXISTS(
      SELECT 1 FROM review_rewards WHERE discount_code = new_code
    ) INTO code_exists;
    
    EXIT WHEN NOT code_exists;
  END LOOP;
  
  RETURN new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create a review reward
CREATE OR REPLACE FUNCTION create_review_reward(
  p_customer_id UUID,
  p_review_id UUID,
  p_product_id TEXT,
  p_discount_percent INTEGER DEFAULT 10,
  p_expires_days INTEGER DEFAULT 90
)
RETURNS TABLE(
  reward_id UUID,
  discount_code TEXT,
  discount_percent INTEGER,
  expires_at TIMESTAMPTZ
) AS $$
DECLARE
  v_code TEXT;
  v_expires TIMESTAMPTZ;
  v_reward_id UUID;
BEGIN
  -- Generate unique code
  v_code := generate_review_reward_code();
  
  -- Calculate expiration (default 90 days)
  v_expires := NOW() + (p_expires_days || ' days')::INTERVAL;
  
  -- Insert the reward
  INSERT INTO review_rewards (
    customer_id, review_id, product_id,
    discount_code, discount_percent, expires_at
  ) VALUES (
    p_customer_id, p_review_id, p_product_id,
    v_code, p_discount_percent, v_expires
  )
  RETURNING id INTO v_reward_id;
  
  -- Return the created reward details
  RETURN QUERY
  SELECT v_reward_id, v_code, p_discount_percent, v_expires;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to redeem a review reward
CREATE OR REPLACE FUNCTION redeem_review_reward(
  p_discount_code TEXT,
  p_order_id UUID
)
RETURNS TABLE(
  success BOOLEAN,
  discount_percent INTEGER,
  message TEXT
) AS $$
DECLARE
  v_reward review_rewards%ROWTYPE;
BEGIN
  -- Find the reward
  SELECT * INTO v_reward
  FROM review_rewards
  WHERE discount_code = upper(p_discount_code)
    AND is_active = TRUE
  LIMIT 1;
  
  -- Check if reward exists
  IF v_reward.id IS NULL THEN
    RETURN QUERY SELECT FALSE, 0, 'Invalid discount code';
    RETURN;
  END IF;
  
  -- Check if already used
  IF v_reward.is_used THEN
    RETURN QUERY SELECT FALSE, 0, 'This discount code has already been used';
    RETURN;
  END IF;
  
  -- Check expiration
  IF v_reward.expires_at IS NOT NULL AND v_reward.expires_at < NOW() THEN
    RETURN QUERY SELECT FALSE, 0, 'This discount code has expired';
    RETURN;
  END IF;
  
  -- Mark as used
  UPDATE review_rewards
  SET 
    is_used = TRUE,
    used_at = NOW(),
    used_on_order_id = p_order_id,
    updated_at = NOW()
  WHERE id = v_reward.id;
  
  RETURN QUERY SELECT TRUE, v_reward.discount_percent, 'Discount applied successfully';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check customer's available review rewards
CREATE OR REPLACE FUNCTION get_customer_review_rewards(p_customer_id UUID)
RETURNS TABLE(
  reward_id UUID,
  discount_code TEXT,
  discount_percent INTEGER,
  product_id TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    rr.id,
    rr.discount_code,
    rr.discount_percent,
    rr.product_id,
    rr.expires_at,
    rr.created_at
  FROM review_rewards rr
  WHERE rr.customer_id = p_customer_id
    AND rr.is_used = FALSE
    AND rr.is_active = TRUE
    AND (rr.expires_at IS NULL OR rr.expires_at > NOW())
  ORDER BY rr.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
