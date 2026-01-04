-- ============================================================================
-- AI STUDIO MONETIZATION - COMPLETE DATABASE MIGRATION
-- ============================================================================
-- Version: 1.0
-- Run this in Supabase SQL Editor
-- This extends the existing subscription system with credit metering
-- ============================================================================

-- ============================================================================
-- SECTION 1: UPDATE SUBSCRIPTION_PLANS TABLE
-- ============================================================================

-- Add new columns for AI credits and features to subscription_plans
ALTER TABLE subscription_plans 
  ADD COLUMN IF NOT EXISTS tier_slug TEXT,
  ADD COLUMN IF NOT EXISTS monthly_credits INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS includes_ai_features BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS store_discount_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS has_exclusive_access BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS has_priority_support BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Create index for tier lookup
CREATE INDEX IF NOT EXISTS idx_subscription_plans_tier ON subscription_plans(tier_slug);
CREATE INDEX IF NOT EXISTS idx_subscription_plans_display_order ON subscription_plans(display_order);

-- ============================================================================
-- SECTION 2: CREDIT BALANCE & TRACKING TABLES
-- ============================================================================

-- Customer credit balances (main credit ledger)
CREATE TABLE IF NOT EXISTS customer_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  
  -- Subscription credits (reset monthly)
  subscription_credits INTEGER DEFAULT 0,
  subscription_credits_used INTEGER DEFAULT 0,
  subscription_cycle_start TIMESTAMPTZ,
  subscription_cycle_end TIMESTAMPTZ,
  
  -- Top-up credits (never expire)
  topup_credits INTEGER DEFAULT 0,
  
  -- Computed fields
  total_available INTEGER GENERATED ALWAYS AS (
    GREATEST(subscription_credits - subscription_credits_used, 0) + topup_credits
  ) STORED,
  
  -- Tier info (denormalized for fast access)
  current_tier TEXT DEFAULT 'free',
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(customer_id)
);

-- Credit transactions (immutable audit log)
CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  
  -- Transaction details
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'subscription_grant',
    'subscription_reset',
    'usage',
    'topup_purchase',
    'refund',
    'admin_adjustment',
    'promotion'
  )),
  
  -- Credit movement
  credits_delta INTEGER NOT NULL,
  credits_before INTEGER NOT NULL,
  credits_after INTEGER NOT NULL,
  
  -- Source identification
  source_type TEXT,
  source_id TEXT,
  
  -- Feature used (for usage transactions)
  feature TEXT,
  
  -- Metadata
  description TEXT,
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Credit top-up packs (product definitions - managed via Admin Panel)
CREATE TABLE IF NOT EXISTS credit_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  credits INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  paddle_price_id TEXT UNIQUE,
  badge_text TEXT,
  badge_color TEXT DEFAULT '#6366f1',
  is_popular BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Top-up purchases (linked to orders)
CREATE TABLE IF NOT EXISTS credit_topup_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  credit_pack_id UUID NOT NULL REFERENCES credit_packs(id),
  order_id UUID REFERENCES orders(id),
  paddle_transaction_id TEXT,
  credits_purchased INTEGER NOT NULL,
  amount_paid DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 3: AI FEATURE TABLES
-- ============================================================================

-- AI generations log (each generation = 1 credit)
CREATE TABLE IF NOT EXISTS ai_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  
  -- Generation details
  feature TEXT NOT NULL CHECK (feature IN (
    'content_studio',
    'business_brain', 
    'prompt_library',
    'document_review',
    'support_chat'
  )),
  generation_type TEXT NOT NULL,
  
  -- Input/Output
  input_prompt TEXT NOT NULL,
  input_context JSONB DEFAULT '{}',
  output_content TEXT NOT NULL,
  
  -- Token tracking
  input_tokens INTEGER,
  output_tokens INTEGER,
  total_tokens INTEGER,
  model_used TEXT DEFAULT 'gemini-1.5-flash',
  
  -- Credit charged
  credits_charged INTEGER DEFAULT 1,
  credit_transaction_id UUID REFERENCES credit_transactions(id),
  
  -- User feedback
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  is_saved BOOLEAN DEFAULT FALSE,
  
  -- Performance
  latency_ms INTEGER,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Brand voice profiles
CREATE TABLE IF NOT EXISTS ai_brand_voices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default',
  tone TEXT,
  style_guidelines TEXT,
  example_content TEXT[] DEFAULT '{}',
  vocabulary JSONB DEFAULT '{}',
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, name)
);

-- Prompt library
CREATE TABLE IF NOT EXISTS ai_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  variables JSONB DEFAULT '[]',
  target_ai TEXT DEFAULT 'universal',
  is_public BOOLEAN DEFAULT FALSE,
  is_system BOOLEAN DEFAULT FALSE,
  usage_count INTEGER DEFAULT 0,
  rating_avg DECIMAL(3,2) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Business context for Business Brain
CREATE TABLE IF NOT EXISTS ai_business_contexts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  business_name TEXT,
  business_type TEXT,
  industry TEXT,
  target_audience TEXT,
  main_challenges TEXT[] DEFAULT '{}',
  goals TEXT[] DEFAULT '{}',
  products_context TEXT,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id)
);

-- Business Brain conversations
CREATE TABLE IF NOT EXISTS ai_brain_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  title TEXT,
  messages JSONB NOT NULL DEFAULT '[]',
  summary TEXT,
  is_archived BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document reviews
CREATE TABLE IF NOT EXISTS ai_document_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN (
    'contract', 'pitch_deck', 'sales_page', 'proposal', 'agreement', 'other'
  )),
  storage_path TEXT,
  file_size_bytes BIGINT,
  extracted_text TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'processing', 'completed', 'failed'
  )),
  overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
  risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
  analysis_result JSONB,
  flags JSONB DEFAULT '[]',
  recommendations JSONB DEFAULT '[]',
  processing_time_ms INTEGER,
  credits_charged INTEGER DEFAULT 1,
  credit_transaction_id UUID REFERENCES credit_transactions(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Support knowledge base (managed via Admin Panel)
CREATE TABLE IF NOT EXISTS ai_support_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  keywords TEXT[] DEFAULT '{}',
  usage_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SECTION 4: INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_customer_credits_customer ON customer_credits(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_credits_tier ON customer_credits(current_tier);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_customer ON credit_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created ON credit_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_credit_topup_purchases_customer ON credit_topup_purchases(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_customer ON ai_generations(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_feature ON ai_generations(feature);
CREATE INDEX IF NOT EXISTS idx_ai_generations_created ON ai_generations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_prompts_category ON ai_prompts(category);
CREATE INDEX IF NOT EXISTS idx_ai_prompts_public ON ai_prompts(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_ai_prompts_system ON ai_prompts(is_system) WHERE is_system = true;
CREATE INDEX IF NOT EXISTS idx_ai_brain_conversations_customer ON ai_brain_conversations(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_document_reviews_customer ON ai_document_reviews(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_document_reviews_status ON ai_document_reviews(status);
CREATE INDEX IF NOT EXISTS idx_ai_support_knowledge_category ON ai_support_knowledge(category);

-- ============================================================================
-- SECTION 5: ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE customer_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_topup_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_brand_voices ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_business_contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_brain_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_document_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_support_knowledge ENABLE ROW LEVEL SECURITY;

-- Service role access (for API routes)
CREATE POLICY "service_customer_credits" ON customer_credits FOR ALL USING (true);
CREATE POLICY "service_credit_transactions" ON credit_transactions FOR ALL USING (true);
CREATE POLICY "service_credit_packs" ON credit_packs FOR ALL USING (true);
CREATE POLICY "service_credit_topup_purchases" ON credit_topup_purchases FOR ALL USING (true);
CREATE POLICY "service_ai_generations" ON ai_generations FOR ALL USING (true);
CREATE POLICY "service_ai_brand_voices" ON ai_brand_voices FOR ALL USING (true);
CREATE POLICY "service_ai_prompts" ON ai_prompts FOR ALL USING (true);
CREATE POLICY "service_ai_business_contexts" ON ai_business_contexts FOR ALL USING (true);
CREATE POLICY "service_ai_brain_conversations" ON ai_brain_conversations FOR ALL USING (true);
CREATE POLICY "service_ai_document_reviews" ON ai_document_reviews FOR ALL USING (true);
CREATE POLICY "service_ai_support_knowledge" ON ai_support_knowledge FOR ALL USING (true);

-- Public read for credit packs and public prompts
CREATE POLICY "public_read_credit_packs" ON credit_packs FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_prompts" ON ai_prompts FOR SELECT 
  USING (is_public = true OR is_system = true);

-- ============================================================================
-- SECTION 6: FUNCTIONS FOR CREDIT MANAGEMENT
-- ============================================================================

-- Function: Consume credits (called on each AI generation)
CREATE OR REPLACE FUNCTION consume_credit(
  p_customer_id UUID,
  p_feature TEXT,
  p_credits INTEGER DEFAULT 1
)
RETURNS TABLE(success BOOLEAN, credits_remaining INTEGER, error_message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits customer_credits%ROWTYPE;
  v_credits_before INTEGER;
  v_credits_after INTEGER;
  v_sub_remaining INTEGER;
  v_topup_needed INTEGER;
BEGIN
  -- Lock the row for update
  SELECT * INTO v_credits 
  FROM customer_credits 
  WHERE customer_id = p_customer_id 
  FOR UPDATE;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 0, 'No credit account found'::TEXT;
    RETURN;
  END IF;
  
  -- Calculate available credits
  v_credits_before := v_credits.total_available;
  
  IF v_credits_before < p_credits THEN
    RETURN QUERY SELECT FALSE, v_credits_before, 'Insufficient credits'::TEXT;
    RETURN;
  END IF;
  
  -- Calculate subscription remaining
  v_sub_remaining := GREATEST(v_credits.subscription_credits - v_credits.subscription_credits_used, 0);
  
  -- Consume from subscription credits first, then top-up
  IF v_sub_remaining >= p_credits THEN
    -- Use subscription credits only
    UPDATE customer_credits 
    SET subscription_credits_used = subscription_credits_used + p_credits,
        updated_at = NOW()
    WHERE customer_id = p_customer_id;
  ELSE
    -- Use remaining subscription credits + top-up credits
    v_topup_needed := p_credits - v_sub_remaining;
    
    UPDATE customer_credits 
    SET subscription_credits_used = subscription_credits,
        topup_credits = topup_credits - v_topup_needed,
        updated_at = NOW()
    WHERE customer_id = p_customer_id;
  END IF;
  
  -- Get new balance
  SELECT total_available INTO v_credits_after
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta, 
    credits_before, credits_after, source_type, feature
  ) VALUES (
    p_customer_id, 'usage', -p_credits,
    v_credits_before, v_credits_after, 'ai_generation', p_feature
  );
  
  RETURN QUERY SELECT TRUE, v_credits_after, NULL::TEXT;
END;
$$;

-- Function: Grant subscription credits (called on subscription start/renewal)
CREATE OR REPLACE FUNCTION grant_subscription_credits(
  p_customer_id UUID,
  p_tier TEXT,
  p_credits INTEGER,
  p_cycle_start TIMESTAMPTZ,
  p_cycle_end TIMESTAMPTZ
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits_before INTEGER;
  v_topup_credits INTEGER;
BEGIN
  -- Get current balance and topup credits
  SELECT COALESCE(total_available, 0), COALESCE(topup_credits, 0) 
  INTO v_credits_before, v_topup_credits
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Upsert credit record
  INSERT INTO customer_credits (
    customer_id, subscription_credits, subscription_credits_used,
    subscription_cycle_start, subscription_cycle_end, current_tier, topup_credits
  ) VALUES (
    p_customer_id, p_credits, 0,
    p_cycle_start, p_cycle_end, p_tier, COALESCE(v_topup_credits, 0)
  )
  ON CONFLICT (customer_id) DO UPDATE SET
    subscription_credits = p_credits,
    subscription_credits_used = 0,
    subscription_cycle_start = p_cycle_start,
    subscription_cycle_end = p_cycle_end,
    current_tier = p_tier,
    updated_at = NOW();
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta,
    credits_before, credits_after, source_type, description
  ) VALUES (
    p_customer_id, 'subscription_grant', p_credits,
    COALESCE(v_credits_before, 0), 
    p_credits + COALESCE(v_topup_credits, 0),
    'subscription',
    'Monthly credit allocation for ' || p_tier || ' tier'
  );
END;
$$;

-- Function: Add top-up credits (called after purchase)
CREATE OR REPLACE FUNCTION add_topup_credits(
  p_customer_id UUID,
  p_credits INTEGER,
  p_source_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits_before INTEGER;
  v_credits_after INTEGER;
BEGIN
  -- Get current balance
  SELECT COALESCE(total_available, 0) INTO v_credits_before
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Add credits (create record if not exists)
  INSERT INTO customer_credits (customer_id, topup_credits, current_tier)
  VALUES (p_customer_id, p_credits, 'free')
  ON CONFLICT (customer_id) DO UPDATE SET
    topup_credits = customer_credits.topup_credits + p_credits,
    updated_at = NOW();
  
  -- Get new balance
  SELECT total_available INTO v_credits_after
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta,
    credits_before, credits_after, source_type, source_id, description
  ) VALUES (
    p_customer_id, 'topup_purchase', p_credits,
    COALESCE(v_credits_before, 0), v_credits_after, 'topup', p_source_id,
    'Purchased ' || p_credits || ' credit top-up pack'
  );
END;
$$;

-- Function: Admin credit adjustment
CREATE OR REPLACE FUNCTION admin_adjust_credits(
  p_customer_id UUID,
  p_credits_delta INTEGER,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credits_before INTEGER;
  v_credits_after INTEGER;
BEGIN
  -- Get current balance
  SELECT COALESCE(total_available, 0) INTO v_credits_before
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Adjust top-up credits (admin adjustments go to topup pool)
  INSERT INTO customer_credits (customer_id, topup_credits, current_tier)
  VALUES (p_customer_id, GREATEST(p_credits_delta, 0), 'free')
  ON CONFLICT (customer_id) DO UPDATE SET
    topup_credits = GREATEST(customer_credits.topup_credits + p_credits_delta, 0),
    updated_at = NOW();
  
  -- Get new balance
  SELECT total_available INTO v_credits_after
  FROM customer_credits
  WHERE customer_id = p_customer_id;
  
  -- Record transaction
  INSERT INTO credit_transactions (
    customer_id, transaction_type, credits_delta,
    credits_before, credits_after, source_type, description
  ) VALUES (
    p_customer_id, 'admin_adjustment', p_credits_delta,
    COALESCE(v_credits_before, 0), v_credits_after, 'admin', p_reason
  );
END;
$$;

-- ============================================================================
-- SECTION 7: VIEWS FOR ADMIN DASHBOARD
-- ============================================================================

-- Credit usage summary view (uses SECURITY INVOKER to respect RLS)
CREATE OR REPLACE VIEW credit_usage_summary 
WITH (security_invoker = on) AS
SELECT 
  cc.customer_id,
  c.email as customer_email,
  cc.current_tier,
  cc.subscription_credits,
  cc.subscription_credits_used,
  cc.subscription_credits - cc.subscription_credits_used as subscription_remaining,
  cc.topup_credits,
  cc.total_available,
  cc.subscription_cycle_start,
  cc.subscription_cycle_end,
  (SELECT COUNT(*) FROM ai_generations ag WHERE ag.customer_id = cc.customer_id) as total_generations,
  (SELECT COUNT(*) FROM ai_generations ag WHERE ag.customer_id = cc.customer_id AND ag.created_at >= cc.subscription_cycle_start) as cycle_generations
FROM customer_credits cc
JOIN customers c ON c.id = cc.customer_id;

-- AI feature usage summary (uses SECURITY INVOKER to respect RLS)
CREATE OR REPLACE VIEW ai_feature_usage_summary 
WITH (security_invoker = on) AS
SELECT 
  feature,
  DATE_TRUNC('day', created_at) as date,
  COUNT(*) as generation_count,
  AVG(latency_ms)::INTEGER as avg_latency_ms,
  SUM(total_tokens) as total_tokens
FROM ai_generations
GROUP BY feature, DATE_TRUNC('day', created_at)
ORDER BY date DESC, feature;

-- ============================================================================
-- SECTION 8: SEED DATA (Default Plans and Packs)
-- ============================================================================

-- Clear existing AI plans to avoid conflicts
DELETE FROM subscription_plans WHERE tier_slug IS NOT NULL;

-- Insert AI subscription plans
INSERT INTO subscription_plans (
  name, slug, description, price, billing_interval, 
  tier_slug, monthly_credits, discount_percent, 
  includes_ai_features, is_popular, store_discount_percent,
  has_exclusive_access, has_priority_support, display_order, features
) VALUES 
  -- Starter Tier
  ('AI Starter Monthly', 'ai-starter-monthly', 
   'AI-powered content creation with 100 monthly credits',
   25.00, 'month', 'starter', 100, 0, TRUE, FALSE, 10.00,
   TRUE, FALSE, 1,
   '["100 AI credits/month", "AI Content Studio", "AI Support Chat", "Prompt Library access", "10% store discount", "Subscriber-exclusive products"]'::jsonb),
   
  ('AI Starter Annual', 'ai-starter-annual',
   'AI-powered content creation - Save 20% annually',
   240.00, 'year', 'starter', 100, 20, TRUE, FALSE, 10.00,
   TRUE, FALSE, 2,
   '["100 AI credits/month", "AI Content Studio", "AI Support Chat", "Prompt Library access", "10% store discount", "Subscriber-exclusive products", "Save $60/year"]'::jsonb),
   
  -- Pro Tier
  ('AI Pro Monthly', 'ai-pro-monthly',
   'Full AI suite with Business Brain and Document Review',
   50.00, 'month', 'pro', 250, 0, TRUE, TRUE, 10.00,
   TRUE, TRUE, 3,
   '["250 AI credits/month", "Everything in Starter", "Unified Business Brain AI", "AI Contract/Pitch Review", "Brand Voice Training", "Priority support"]'::jsonb),
   
  ('AI Pro Annual', 'ai-pro-annual',
   'Full AI suite - Save 20% annually',
   480.00, 'year', 'pro', 250, 20, TRUE, TRUE, 10.00,
   TRUE, TRUE, 4,
   '["250 AI credits/month", "Everything in Starter", "Unified Business Brain AI", "AI Contract/Pitch Review", "Brand Voice Training", "Priority support", "Save $120/year"]'::jsonb),
   
  -- Elite Tier
  ('AI Elite Monthly', 'ai-elite-monthly',
   'Maximum power with 1500 credits and advanced features',
   200.00, 'month', 'elite', 1500, 0, TRUE, FALSE, 10.00,
   TRUE, TRUE, 5,
   '["1500 AI credits/month", "Everything in Pro", "Advanced analytics", "API access (coming soon)", "White-glove onboarding"]'::jsonb),
   
  ('AI Elite Annual', 'ai-elite-annual',
   'Maximum power - Save 20% annually',
   1920.00, 'year', 'elite', 1500, 20, TRUE, FALSE, 10.00,
   TRUE, TRUE, 6,
   '["1500 AI credits/month", "Everything in Pro", "Advanced analytics", "API access (coming soon)", "White-glove onboarding", "Save $480/year"]'::jsonb);

-- Insert credit packs
INSERT INTO credit_packs (name, slug, description, credits, price, is_popular, display_order) VALUES
  ('Boost Pack', 'boost', 'Perfect for occasional extra usage', 50, 10.00, FALSE, 1),
  ('Power Pack', 'power', 'Best value for regular users', 150, 25.00, TRUE, 2),
  ('Mega Pack', 'mega', 'Maximum savings for power users', 500, 75.00, FALSE, 3)
ON CONFLICT (slug) DO UPDATE SET
  credits = EXCLUDED.credits,
  price = EXCLUDED.price,
  description = EXCLUDED.description;

-- ============================================================================
-- SECTION 9: TRIGGERS
-- ============================================================================

-- Update timestamps trigger for credit_packs
DROP TRIGGER IF EXISTS update_credit_packs_updated_at ON credit_packs;
CREATE TRIGGER update_credit_packs_updated_at BEFORE UPDATE ON credit_packs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update timestamps trigger for ai_brand_voices
DROP TRIGGER IF EXISTS update_ai_brand_voices_updated_at ON ai_brand_voices;
CREATE TRIGGER update_ai_brand_voices_updated_at BEFORE UPDATE ON ai_brand_voices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update timestamps trigger for ai_prompts
DROP TRIGGER IF EXISTS update_ai_prompts_updated_at ON ai_prompts;
CREATE TRIGGER update_ai_prompts_updated_at BEFORE UPDATE ON ai_prompts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update timestamps trigger for ai_business_contexts
DROP TRIGGER IF EXISTS update_ai_business_contexts_updated_at ON ai_business_contexts;
CREATE TRIGGER update_ai_business_contexts_updated_at BEFORE UPDATE ON ai_business_contexts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update timestamps trigger for ai_brain_conversations
DROP TRIGGER IF EXISTS update_ai_brain_conversations_updated_at ON ai_brain_conversations;
CREATE TRIGGER update_ai_brain_conversations_updated_at BEFORE UPDATE ON ai_brain_conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update timestamps trigger for ai_document_reviews
DROP TRIGGER IF EXISTS update_ai_document_reviews_updated_at ON ai_document_reviews;
CREATE TRIGGER update_ai_document_reviews_updated_at BEFORE UPDATE ON ai_document_reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update timestamps trigger for ai_support_knowledge
DROP TRIGGER IF EXISTS update_ai_support_knowledge_updated_at ON ai_support_knowledge;
CREATE TRIGGER update_ai_support_knowledge_updated_at BEFORE UPDATE ON ai_support_knowledge
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- Next steps:
-- 1. Run this migration in Supabase SQL Editor
-- 2. Configure Paddle products and add paddle_price_id to subscription_plans
-- 3. Manage plans and packs via Admin Panel > Subscription Management
-- ============================================================================
