-- ============================================================================
-- AI MODULES MIGRATION
-- Adds feature configurations for new AI modules:
-- 1. Virtual Studio (AI Image Generation)
-- 2. Cinematic Creator (AI Video Generation)
-- 3. Growth Engine (AI SEO Audit)
-- 4. Audio Lab (AI Music Generation)
-- ============================================================================

-- Insert new feature configurations into ai_feature_config table
INSERT INTO ai_feature_config (feature_key, name, description, credits_per_use, min_tier, is_active)
VALUES 
  ('virtual_studio', 'Virtual Studio', 'AI-powered image generation for product photography, ad creatives, and brand assets', 2, 'starter', true),
  ('cinematic_creator', 'Cinematic Creator', 'AI video generation for commercials, social reels, and explainer videos', 5, 'starter', true),
  ('growth_engine', 'Growth Engine', 'Real-time SEO audit with SERP analysis, technical health checks, and optimization recommendations', 5, 'starter', true),
  ('audio_lab', 'Audio Lab', 'AI music and audio generation for ads, podcasts, and brand content', 4, 'starter', true)
ON CONFLICT (feature_key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  credits_per_use = EXCLUDED.credits_per_use,
  min_tier = EXCLUDED.min_tier,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();

-- ============================================================================
-- AI IMAGE GENERATIONS TABLE
-- Stores history and assets for Virtual Studio image generation
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_image_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  negative_prompt TEXT,
  style_preset TEXT DEFAULT 'photorealistic',
  aspect_ratio TEXT DEFAULT '1:1',
  image_url TEXT,
  thumbnail_url TEXT,
  model_used TEXT DEFAULT 'gemini-2.0-flash-exp',
  generation_params JSONB DEFAULT '{}',
  credits_charged INTEGER DEFAULT 2,
  latency_ms INTEGER,
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for image generations
CREATE INDEX IF NOT EXISTS idx_ai_image_generations_customer ON ai_image_generations(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_image_generations_created ON ai_image_generations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_image_generations_style ON ai_image_generations(style_preset);

-- RLS for ai_image_generations
ALTER TABLE ai_image_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_manage_ai_image_generations" ON ai_image_generations 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "users_view_own_image_generations" ON ai_image_generations 
  FOR SELECT USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

-- ============================================================================
-- AI VIDEO PROJECTS TABLE
-- Stores video generation projects for Cinematic Creator
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_video_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  title TEXT,
  prompt TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('text', 'image')),
  source_image_url TEXT,
  video_style TEXT DEFAULT 'commercial',
  duration_seconds INTEGER DEFAULT 15,
  video_url TEXT,
  thumbnail_url TEXT,
  model_used TEXT DEFAULT 'veo-2.0-generate-001',
  generation_params JSONB DEFAULT '{}',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  credits_charged INTEGER DEFAULT 5,
  latency_ms INTEGER,
  is_favorite BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Indexes for video projects
CREATE INDEX IF NOT EXISTS idx_ai_video_projects_customer ON ai_video_projects(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_video_projects_status ON ai_video_projects(status);
CREATE INDEX IF NOT EXISTS idx_ai_video_projects_created ON ai_video_projects(created_at DESC);

-- RLS for ai_video_projects
ALTER TABLE ai_video_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_manage_ai_video_projects" ON ai_video_projects 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "users_view_own_video_projects" ON ai_video_projects 
  FOR SELECT USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

-- ============================================================================
-- AI SEO AUDITS TABLE
-- Stores SEO audit reports for Growth Engine
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_seo_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  target_url TEXT NOT NULL,
  competitor_urls TEXT[] DEFAULT '{}',
  audit_type TEXT DEFAULT 'full' CHECK (audit_type IN ('full', 'technical', 'content', 'keywords')),
  overall_score INTEGER,
  technical_score INTEGER,
  content_score INTEGER,
  keyword_score INTEGER,
  serp_data JSONB DEFAULT '{}',
  technical_issues JSONB DEFAULT '[]',
  content_recommendations JSONB DEFAULT '[]',
  keyword_opportunities JSONB DEFAULT '[]',
  competitor_analysis JSONB DEFAULT '{}',
  full_report JSONB DEFAULT '{}',
  pdf_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  credits_charged INTEGER DEFAULT 5,
  latency_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Indexes for SEO audits
CREATE INDEX IF NOT EXISTS idx_ai_seo_audits_customer ON ai_seo_audits(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_seo_audits_status ON ai_seo_audits(status);
CREATE INDEX IF NOT EXISTS idx_ai_seo_audits_created ON ai_seo_audits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_seo_audits_target_url ON ai_seo_audits(target_url);

-- RLS for ai_seo_audits
ALTER TABLE ai_seo_audits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_manage_ai_seo_audits" ON ai_seo_audits 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "users_view_own_seo_audits" ON ai_seo_audits 
  FOR SELECT USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));

-- ============================================================================
-- AI AUDIO GENERATIONS TABLE
-- Stores music and audio generations for Audio Lab
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_audio_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  audio_type TEXT DEFAULT 'music' CHECK (audio_type IN ('music', 'sound_effect', 'ambient')),
  genre TEXT,
  mood TEXT,
  tempo_bpm INTEGER,
  duration_seconds INTEGER DEFAULT 30,
  audio_url TEXT,
  waveform_data JSONB DEFAULT '[]',
  model_used TEXT DEFAULT 'elevenlabs-music',
  generation_params JSONB DEFAULT '{}',
  credits_charged INTEGER DEFAULT 4,
  latency_ms INTEGER,
  is_favorite BOOLEAN DEFAULT FALSE,
  download_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for audio generations
CREATE INDEX IF NOT EXISTS idx_ai_audio_generations_customer ON ai_audio_generations(customer_id);
CREATE INDEX IF NOT EXISTS idx_ai_audio_generations_type ON ai_audio_generations(audio_type);
CREATE INDEX IF NOT EXISTS idx_ai_audio_generations_genre ON ai_audio_generations(genre);
CREATE INDEX IF NOT EXISTS idx_ai_audio_generations_created ON ai_audio_generations(created_at DESC);

-- RLS for ai_audio_generations
ALTER TABLE ai_audio_generations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_manage_ai_audio_generations" ON ai_audio_generations 
  FOR ALL USING ((SELECT auth.role()) = 'service_role');
CREATE POLICY "users_view_own_audio_generations" ON ai_audio_generations 
  FOR SELECT USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid()::text)));
