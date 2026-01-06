-- ============================================================================
-- RLS PERFORMANCE FIXES - AI Media Tables
-- ============================================================================
-- Generated: 2026-01-07
-- Purpose: Fix auth_rls_initplan and multiple_permissive_policies warnings
-- 
-- Tables fixed:
-- - ai_seo_audits
-- - ai_image_generations  
-- - ai_video_projects
-- - ai_audio_generations
--
-- Fixes:
-- 1. Uses (SELECT auth.uid()) pattern for InitPlan optimization
-- 2. Removes service_manage_* policies (service role bypasses RLS anyway)
-- 3. Consolidates to single user-ownership policy per table
-- ============================================================================

-- ============================================================================
-- ai_seo_audits
-- ============================================================================
DROP POLICY IF EXISTS "service_manage_ai_seo_audits" ON ai_seo_audits;
DROP POLICY IF EXISTS "users_view_own_seo_audits" ON ai_seo_audits;

-- Single consolidated policy: Users can view their own SEO audits
CREATE POLICY "users_manage_own_seo_audits" ON ai_seo_audits
  FOR ALL
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid())::text));

-- ============================================================================
-- ai_image_generations
-- ============================================================================
DROP POLICY IF EXISTS "service_manage_ai_image_generations" ON ai_image_generations;
DROP POLICY IF EXISTS "users_view_own_image_generations" ON ai_image_generations;

-- Single consolidated policy: Users can view their own image generations
CREATE POLICY "users_manage_own_image_generations" ON ai_image_generations
  FOR ALL
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid())::text));

-- ============================================================================
-- ai_video_projects
-- ============================================================================
DROP POLICY IF EXISTS "service_manage_ai_video_projects" ON ai_video_projects;
DROP POLICY IF EXISTS "users_view_own_video_projects" ON ai_video_projects;

-- Single consolidated policy: Users can view their own video projects
CREATE POLICY "users_manage_own_video_projects" ON ai_video_projects
  FOR ALL
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid())::text));

-- ============================================================================
-- ai_audio_generations
-- ============================================================================
DROP POLICY IF EXISTS "service_manage_ai_audio_generations" ON ai_audio_generations;
DROP POLICY IF EXISTS "users_view_own_audio_generations" ON ai_audio_generations;

-- Single consolidated policy: Users can view their own audio generations
CREATE POLICY "users_manage_own_audio_generations" ON ai_audio_generations
  FOR ALL
  USING (customer_id IN (SELECT id FROM customers WHERE clerk_id = (SELECT auth.uid())::text));

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- After running this migration:
-- 1. Go to Supabase Dashboard → Database → Linter
-- 2. All 24 warnings should be resolved
