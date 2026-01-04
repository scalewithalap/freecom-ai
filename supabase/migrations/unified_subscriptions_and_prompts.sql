-- ============================================
-- Unified Subscription System & Prompts Migration
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- 1. Fix Multiple Permissive RLS Policies
-- ============================================

-- Fix ai_prompts table policies
DROP POLICY IF EXISTS "public_read_prompts" ON public.ai_prompts;
DROP POLICY IF EXISTS "service_ai_prompts" ON public.ai_prompts;

-- Create single consolidated policy for SELECT (allow all reads)
CREATE POLICY "allow_read_ai_prompts" ON public.ai_prompts
  FOR SELECT
  USING (true);

-- Fix credit_packs table policies
DROP POLICY IF EXISTS "public_read_credit_packs" ON public.credit_packs;
DROP POLICY IF EXISTS "service_credit_packs" ON public.credit_packs;

-- Create single consolidated policy for SELECT (allow all reads)
CREATE POLICY "allow_read_credit_packs" ON public.credit_packs
  FOR SELECT
  USING (true);

-- Fix marketing_popups table policies
DROP POLICY IF EXISTS "Allow authenticated read all popups" ON public.marketing_popups;
DROP POLICY IF EXISTS "Allow public read active popups" ON public.marketing_popups;

-- Create single consolidated policy for SELECT (allow all reads)
CREATE POLICY "allow_read_marketing_popups" ON public.marketing_popups
  FOR SELECT
  USING (true);

-- ============================================
-- 2. Ensure subscription_plans table has all required columns
-- ============================================

ALTER TABLE subscription_plans 
  ADD COLUMN IF NOT EXISTS has_early_access BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_premium_products_access BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS tier_slug TEXT,
  ADD COLUMN IF NOT EXISTS monthly_credits INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS has_exclusive_access BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_priority_support BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS includes_ai_features BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS store_discount_percent NUMERIC(5,2) DEFAULT 0;

-- Update existing tiers with appropriate defaults based on tier
UPDATE subscription_plans 
SET 
  has_early_access = CASE 
    WHEN tier_slug = 'starter' THEN false 
    WHEN tier_slug = 'pro' THEN true 
    WHEN tier_slug = 'elite' THEN true 
    ELSE false 
  END,
  has_premium_products_access = CASE 
    WHEN tier_slug = 'starter' THEN false 
    WHEN tier_slug = 'pro' THEN true 
    WHEN tier_slug = 'elite' THEN true 
    ELSE false 
  END,
  store_discount_percent = CASE 
    WHEN tier_slug = 'starter' THEN 5 
    WHEN tier_slug = 'pro' THEN 10 
    WHEN tier_slug = 'elite' THEN 15 
    ELSE COALESCE(store_discount_percent, 0)
  END
WHERE tier_slug IS NOT NULL;

-- ============================================
-- 3. Create prompts table
-- ============================================

CREATE TABLE IF NOT EXISTS prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  prompt_text TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  tags TEXT[] DEFAULT '{}',
  target_ai TEXT DEFAULT 'universal',
  is_premium BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  rating_avg NUMERIC(3,2) DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_prompts_category ON prompts(category);
CREATE INDEX IF NOT EXISTS idx_prompts_is_premium ON prompts(is_premium);
CREATE INDEX IF NOT EXISTS idx_prompts_is_active ON prompts(is_active);

-- Enable RLS
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for prompts
DROP POLICY IF EXISTS "Authenticated users can read non-premium prompts" ON prompts;
CREATE POLICY "Authenticated users can read non-premium prompts"
  ON prompts FOR SELECT
  TO authenticated
  USING (is_active = true AND is_premium = false);

-- ============================================
-- 4. Seed initial prompts from curated library
-- ============================================

-- Only insert if table is empty
INSERT INTO prompts (title, description, prompt_text, category, tags, is_premium, display_order)
SELECT * FROM (VALUES

-- Social Media prompts
('Viral Social Media Hook', 
 'Generate attention-grabbing hooks for social media posts that stop the scroll',
 'Create 5 viral hook options for a social media post about [TOPIC]. Each hook should:
- Be under 10 words
- Create curiosity or urgency
- Be emotionally engaging
- Work for [PLATFORM]

Format: Number each hook and explain why it works.',
 'social_media', 
 ARRAY['viral', 'hooks', 'engagement'],
 false, 1),

('30-Day Content Calendar',
 'Generate a month''s worth of social media content ideas',
 'Create a 30-day social media content calendar for [BUSINESS TYPE] targeting [AUDIENCE].

Include for each day:
- Post type (carousel, reel, story, static)
- Hook/headline
- Key message or CTA
- Hashtag suggestions (3-5)

Mix content pillars:
- Educational (40%)
- Entertaining (30%)
- Promotional (20%)
- Community/Engagement (10%)',
 'social_media',
 ARRAY['content calendar', 'planning', 'strategy'],
 true, 2),

-- Email prompts
('High-Converting Email Subject Line',
 'Generate email subject lines that maximize open rates',
 'Generate 10 email subject lines for [EMAIL PURPOSE] targeting [AUDIENCE].

Requirements:
- Mix of curiosity, urgency, and benefit-driven
- Under 50 characters each
- No spam trigger words
- Include emoji options

For each, rate its predicted open rate (Low/Medium/High) and explain why.',
 'email',
 ARRAY['email', 'subject lines', 'conversions'],
 false, 3),

('Email Welcome Sequence',
 'Create a 5-email nurture sequence for new subscribers',
 'Create a 5-email welcome sequence for [BUSINESS TYPE].

For each email, provide:
1. Subject line (and preview text)
2. Email purpose/goal
3. Full email copy
4. Call-to-action

Sequence structure:
- Email 1: Welcome + Brand story + Quick win
- Email 2: Value delivery + Share top resource
- Email 3: Social proof + Case study
- Email 4: Address common objection
- Email 5: Soft pitch with special offer

Tone: [CASUAL/PROFESSIONAL/FRIENDLY]',
 'email',
 ARRAY['email sequence', 'nurture', 'automation'],
 true, 4),

-- Copywriting prompts
('Product Description Writer',
 'Create compelling product descriptions that sell',
 'Write a compelling product description for [PRODUCT NAME].

Product details:
- Features: [LIST FEATURES]
- Target audience: [AUDIENCE]
- Price point: [PRICE]
- Unique selling point: [USP]

Include:
1. Headline (benefit-focused)
2. Opening hook (problem/solution)
3. Feature bullets with benefits
4. Social proof placeholder
5. Call-to-action

Tone: [TONE]',
 'copywriting',
 ARRAY['product', 'ecommerce', 'descriptions'],
 false, 5),

('Landing Page Copy',
 'Generate high-converting landing page sections',
 'Write landing page copy for [PRODUCT/SERVICE].

Target audience: [AUDIENCE]
Main benefit: [BENEFIT]
Key objections: [LIST OBJECTIONS]

Generate copy for:
1. Hero section (headline + subheadline + CTA)
2. Problem statement section
3. Solution/benefits section (3-5 bullets)
4. Features with benefit-oriented descriptions
5. Social proof section template
6. FAQ section (5 questions)
7. Final CTA section

Use persuasive copywriting principles: specificity, urgency, scarcity, social proof.',
 'copywriting',
 ARRAY['landing page', 'conversion', 'website'],
 true, 6),

-- Sales prompts
('AIDA Sales Framework',
 'Structure any sales message using the proven AIDA framework',
 'Create a sales message for [PRODUCT/SERVICE] using the AIDA framework.

Context:
- Product: [PRODUCT]
- Target audience: [AUDIENCE]
- Main pain point: [PAIN POINT]
- Key benefit: [BENEFIT]

Structure:
**Attention:** Grab attention with a bold statement or question
**Interest:** Build interest by addressing their specific situation
**Desire:** Create desire by painting the transformation
**Action:** Clear, compelling call-to-action

Tone: [TONE]
Length: [SHORT/MEDIUM/LONG]',
 'sales',
 ARRAY['AIDA', 'framework', 'sales copy'],
 false, 7),

('Objection Handler Script',
 'Prepare responses for common sales objections',
 'Create objection handling scripts for [PRODUCT/SERVICE].

Common objections to address:
1. "It''s too expensive"
2. "I need to think about it"
3. "I need to talk to my [partner/team]"
4. "I''ve tried something similar before"
5. "I don''t have time right now"

For each objection, provide:
- Empathy statement
- Clarifying question
- Reframe/response
- Bridge to close

Product context: [PRODUCT DETAILS]
Target audience: [AUDIENCE]',
 'sales',
 ARRAY['objections', 'sales', 'scripts'],
 true, 8),

-- Strategy prompts
('Competitor Analysis Prompt',
 'Analyze competitors and identify strategic opportunities',
 'Analyze my competitor for strategic insights.

My business: [YOUR BUSINESS]
Competitor: [COMPETITOR NAME]
Competitor website/info: [URL OR DETAILS]

Analyze:
1. **Positioning**: How do they position themselves?
2. **Messaging**: What are their key messages?
3. **Strengths**: What do they do well?
4. **Weaknesses**: Where are their gaps?
5. **Opportunities**: How can I differentiate?

Provide actionable recommendations for each area.',
 'strategy',
 ARRAY['competitor', 'analysis', 'strategy'],
 false, 9),

('SWOT Analysis Generator',
 'Generate a comprehensive SWOT analysis for your business',
 'Generate a SWOT analysis for [BUSINESS/PRODUCT].

Business context:
- Industry: [INDUSTRY]
- Current stage: [STARTUP/GROWTH/MATURE]
- Target market: [MARKET]
- Key differentiator: [USP]

For each category, provide:
- 5-7 bullet points with specific examples
- Prioritized by impact

Additionally, provide:
- 3 strategies to leverage strengths against opportunities
- 3 strategies to address weaknesses using strengths
- Key actions for next 90 days',
 'strategy',
 ARRAY['SWOT', 'strategic planning', 'business'],
 true, 10),

-- Marketing prompts
('Value Proposition Canvas',
 'Create a compelling value proposition for your offering',
 'Create a value proposition for [PRODUCT/SERVICE].

Target customer:
- Segment: [SEGMENT]
- Job-to-be-done: [MAIN JOB]
- Current solution: [CURRENT SOLUTION]

Provide:
1. Customer profile
   - Jobs (functional, emotional, social)
   - Pains (top 5)
   - Gains (top 5)

2. Value map
   - Products/services offered
   - Pain relievers (how you address each pain)
   - Gain creators (how you deliver each gain)

3. Value proposition statement
   - For [customer] who [need], our [product] is a [category] that [benefit]. Unlike [competitor], we [differentiator].',
 'marketing',
 ARRAY['value proposition', 'positioning', 'strategy'],
 false, 11),

('Brand Voice Guidelines',
 'Define your brand''s unique voice and tone',
 'Create brand voice guidelines for [BRAND NAME].

Brand context:
- Industry: [INDUSTRY]
- Target audience: [AUDIENCE]
- Brand personality: [PERSONALITY TRAITS]
- Competitors sound like: [COMPETITOR TONE]

Generate:
1. Voice characteristics (3-4 traits with descriptions)
2. Tone variations by context (social, email, support, sales)
3. Do''s and Don''ts list
4. Example phrases for common situations
5. Words to use / Words to avoid
6. Sample social media posts in brand voice
7. Sample customer support response in brand voice',
 'marketing',
 ARRAY['branding', 'voice', 'guidelines'],
 true, 12),

-- Productivity prompts
('Meeting Agenda Generator',
 'Create effective meeting agendas that drive results',
 'Create a meeting agenda for [MEETING TYPE].

Meeting details:
- Purpose: [PURPOSE]
- Attendees: [WHO]
- Duration: [TIME]
- Desired outcome: [OUTCOME]

Include:
1. Pre-meeting prep (what attendees should review)
2. Time-boxed agenda items with:
   - Topic
   - Owner
   - Time allocation
   - Goal (inform, discuss, decide)
3. Action items template
4. Follow-up cadence

Make it focused and results-oriented.',
 'productivity',
 ARRAY['meetings', 'agenda', 'productivity'],
 false, 13),

('Weekly Review Template',
 'Structure your weekly planning and reflection',
 'Create a weekly review and planning template.

Context:
- Role: [YOUR ROLE]
- Key focus areas: [AREAS]
- Current projects: [PROJECTS]

Template sections:
1. **Last Week Review**
   - Wins/Accomplishments
   - Lessons learned
   - What didn''t work
   - Incomplete items analysis

2. **This Week Planning**
   - Top 3 priorities (must complete)
   - Secondary goals
   - Meetings prep needed
   - Potential blockers

3. **Energy Management**
   - High-energy work slots
   - Recovery/buffer time
   - Focus blocks

4. **Personal Check-in**
   - Energy level assessment
   - What I need this week',
 'productivity',
 ARRAY['planning', 'review', 'productivity'],
 false, 14)

) AS v(title, description, prompt_text, category, tags, is_premium, display_order)
WHERE NOT EXISTS (SELECT 1 FROM prompts LIMIT 1);
