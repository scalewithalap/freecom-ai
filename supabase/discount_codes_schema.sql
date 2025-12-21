-- Discount Codes Schema for Zero Headache
-- Run this in Supabase SQL Editor

-- Create discount_codes table
CREATE TABLE IF NOT EXISTS discount_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  
  -- Discount Type: 'percentage', 'fixed', 'free_shipping'
  discount_type VARCHAR(20) NOT NULL DEFAULT 'percentage',
  
  -- Discount Value (percentage or fixed amount)
  discount_value DECIMAL(10, 2) NOT NULL DEFAULT 0,
  
  -- Minimum order amount required
  min_order_amount DECIMAL(10, 2) DEFAULT 0,
  
  -- Maximum discount amount (for percentage discounts)
  max_discount_amount DECIMAL(10, 2),
  
  -- Usage limits
  usage_limit INTEGER, -- Total times code can be used (null = unlimited)
  usage_per_customer INTEGER DEFAULT 1, -- Times per customer (null = unlimited)
  times_used INTEGER DEFAULT 0,
  
  -- Validity period
  starts_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  
  -- Restrictions
  first_purchase_only BOOLEAN DEFAULT FALSE,
  specific_products UUID[], -- Array of product IDs (null = all products)
  excluded_products UUID[], -- Products excluded from discount
  
  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by VARCHAR(255)
);

-- Create discount_code_usage table to track usage
CREATE TABLE IF NOT EXISTS discount_code_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  discount_code_id UUID REFERENCES discount_codes(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  discount_amount DECIMAL(10, 2) NOT NULL,
  used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_discount_codes_code ON discount_codes(code);
CREATE INDEX IF NOT EXISTS idx_discount_codes_active ON discount_codes(is_active);
CREATE INDEX IF NOT EXISTS idx_discount_codes_expires ON discount_codes(expires_at);
CREATE INDEX IF NOT EXISTS idx_discount_code_usage_code ON discount_code_usage(discount_code_id);
CREATE INDEX IF NOT EXISTS idx_discount_code_usage_customer ON discount_code_usage(customer_id);

-- Enable RLS
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_code_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for discount_codes
CREATE POLICY "Allow service role full access to discount_codes"
  ON discount_codes FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Allow public read access to active discount_codes"
  ON discount_codes FOR SELECT
  USING (is_active = true);

-- RLS Policies for discount_code_usage
CREATE POLICY "Allow service role full access to discount_code_usage"
  ON discount_code_usage FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_discount_code_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_discount_codes_updated_at ON discount_codes;
CREATE TRIGGER update_discount_codes_updated_at
  BEFORE UPDATE ON discount_codes
  FOR EACH ROW
  EXECUTE FUNCTION update_discount_code_timestamp();

-- Insert some sample discount codes
INSERT INTO discount_codes (code, description, discount_type, discount_value, min_order_amount, expires_at, first_purchase_only)
VALUES 
  ('WELCOME10', 'Welcome discount for new customers', 'percentage', 10, 0, NULL, TRUE),
  ('SAVE20', 'Save $20 on orders over $50', 'fixed', 20, 50, NULL, FALSE)
ON CONFLICT (code) DO NOTHING;
