-- Gifting Workflow Schema
-- Allows customers to purchase products as gifts for others

-- ============================================================================
-- GIFT PURCHASES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS gift_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id UUID NOT NULL,
  product_id TEXT NOT NULL,
  
  -- Gifter (purchaser) info
  gifter_customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  gifter_name TEXT NOT NULL,
  gifter_email TEXT NOT NULL,
  
  -- Recipient info
  recipient_email TEXT NOT NULL,
  recipient_name TEXT,
  
  -- Gift details
  gift_message TEXT, -- Optional personal message
  gift_code TEXT NOT NULL UNIQUE, -- Unique code for redemption
  
  -- Delivery options
  send_immediately BOOLEAN DEFAULT TRUE,
  scheduled_send_at TIMESTAMPTZ, -- For scheduled delivery
  sent_at TIMESTAMPTZ, -- When email was sent
  
  -- Redemption tracking
  is_redeemed BOOLEAN DEFAULT FALSE,
  redeemed_at TIMESTAMPTZ,
  redeemed_by_customer_id UUID REFERENCES customers(id),
  
  -- Status
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'redeemed', 'expired', 'cancelled')),
  expires_at TIMESTAMPTZ, -- Optional expiration (e.g., 1 year from purchase)
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gift_purchases_gifter 
  ON gift_purchases(gifter_customer_id);

CREATE INDEX IF NOT EXISTS idx_gift_purchases_recipient 
  ON gift_purchases(recipient_email);

CREATE INDEX IF NOT EXISTS idx_gift_purchases_code 
  ON gift_purchases(gift_code) 
  WHERE is_redeemed = FALSE;

CREATE INDEX IF NOT EXISTS idx_gift_purchases_status 
  ON gift_purchases(status, scheduled_send_at);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE gift_purchases ENABLE ROW LEVEL SECURITY;

-- Gifters can view their sent gifts
CREATE POLICY "Gifters can view own sent gifts"
  ON gift_purchases
  FOR SELECT
  USING (
    gifter_customer_id IN (
      SELECT id FROM customers WHERE clerk_id = auth.uid()::text
    )
  );

-- Recipients can view gifts sent to them
CREATE POLICY "Recipients can view received gifts"
  ON gift_purchases
  FOR SELECT
  USING (
    recipient_email IN (
      SELECT email FROM customers WHERE clerk_id = auth.uid()::text
    )
  );

-- Service role can manage all
CREATE POLICY "Service role can manage gifts"
  ON gift_purchases
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Generate unique gift code
CREATE OR REPLACE FUNCTION generate_gift_code()
RETURNS TEXT AS $$
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate code: GIFT-XXXXXXXX (8 characters)
    new_code := 'GIFT-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 8));
    
    SELECT EXISTS(
      SELECT 1 FROM gift_purchases WHERE gift_code = new_code
    ) INTO code_exists;
    
    EXIT WHEN NOT code_exists;
  END LOOP;
  
  RETURN new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Redeem a gift
CREATE OR REPLACE FUNCTION redeem_gift(
  p_gift_code TEXT,
  p_customer_id UUID
)
RETURNS TABLE(
  success BOOLEAN,
  product_id TEXT,
  product_name TEXT,
  message TEXT
) AS $$
DECLARE
  v_gift gift_purchases%ROWTYPE;
  v_product_name TEXT;
BEGIN
  -- Find the gift
  SELECT * INTO v_gift
  FROM gift_purchases
  WHERE gift_code = upper(p_gift_code)
  LIMIT 1;
  
  -- Check if gift exists
  IF v_gift.id IS NULL THEN
    RETURN QUERY SELECT FALSE, NULL::TEXT, NULL::TEXT, 'Invalid gift code';
    RETURN;
  END IF;
  
  -- Check if already redeemed
  IF v_gift.is_redeemed THEN
    RETURN QUERY SELECT FALSE, NULL::TEXT, NULL::TEXT, 'This gift has already been redeemed';
    RETURN;
  END IF;
  
  -- Check if expired
  IF v_gift.expires_at IS NOT NULL AND v_gift.expires_at < NOW() THEN
    UPDATE gift_purchases SET status = 'expired', updated_at = NOW() WHERE id = v_gift.id;
    RETURN QUERY SELECT FALSE, NULL::TEXT, NULL::TEXT, 'This gift has expired';
    RETURN;
  END IF;
  
  -- Check if cancelled
  IF v_gift.status = 'cancelled' THEN
    RETURN QUERY SELECT FALSE, NULL::TEXT, NULL::TEXT, 'This gift has been cancelled';
    RETURN;
  END IF;
  
  -- Get product name
  SELECT name INTO v_product_name FROM products WHERE id = v_gift.product_id;
  
  -- Mark as redeemed
  UPDATE gift_purchases
  SET 
    is_redeemed = TRUE,
    redeemed_at = NOW(),
    redeemed_by_customer_id = p_customer_id,
    status = 'redeemed',
    updated_at = NOW()
  WHERE id = v_gift.id;
  
  -- Create purchase record for the recipient
  INSERT INTO purchases (customer_id, product_id, order_id)
  VALUES (p_customer_id, v_gift.product_id, v_gift.order_id)
  ON CONFLICT (customer_id, product_id) DO NOTHING;
  
  RETURN QUERY SELECT TRUE, v_gift.product_id, COALESCE(v_product_name, 'Product'), 'Gift redeemed successfully! The product is now in your library.';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get pending gifts to send (for cron job)
CREATE OR REPLACE FUNCTION get_pending_gifts_to_send()
RETURNS TABLE(
  gift_id UUID,
  gift_code TEXT,
  recipient_email TEXT,
  recipient_name TEXT,
  gifter_name TEXT,
  gift_message TEXT,
  product_id TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    gp.id,
    gp.gift_code,
    gp.recipient_email,
    gp.recipient_name,
    gp.gifter_name,
    gp.gift_message,
    gp.product_id
  FROM gift_purchases gp
  WHERE gp.status = 'pending'
    AND gp.sent_at IS NULL
    AND (gp.send_immediately = TRUE OR (gp.scheduled_send_at IS NOT NULL AND gp.scheduled_send_at <= NOW()))
  ORDER BY gp.created_at ASC
  LIMIT 50;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
