-- Add href column to ai_feature_config for dynamic navigation
-- This allows AI tools in the header to be fetched from Supabase

ALTER TABLE ai_feature_config 
ADD COLUMN IF NOT EXISTS href TEXT;

ALTER TABLE ai_feature_config 
ADD COLUMN IF NOT EXISTS icon_key TEXT;

ALTER TABLE ai_feature_config 
ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

UPDATE ai_feature_config SET href = '/growth-engine', icon_key = 'search', display_order = 1 WHERE feature_key = 'growth_engine';
UPDATE ai_feature_config SET href = '/brain', icon_key = 'brain', display_order = 2 WHERE feature_key = 'chat';
UPDATE ai_feature_config SET href = '/review', icon_key = 'file-search', display_order = 3 WHERE feature_key = 'review_analyze';
UPDATE ai_feature_config SET href = '/idea-auditor', icon_key = 'sparkles', display_order = 4 WHERE feature_key = 'idea_audit';
UPDATE ai_feature_config SET href = '/studio', icon_key = 'pen-tool', display_order = 5 WHERE feature_key = 'content_generate';
UPDATE ai_feature_config SET href = '/prompts', icon_key = 'book-open', display_order = 6 WHERE feature_key = 'prompts';
UPDATE ai_feature_config SET href = '/virtual-studio', icon_key = 'image', display_order = 7 WHERE feature_key = 'virtual_studio';
UPDATE ai_feature_config SET href = '/cinematic-creator', icon_key = 'film', display_order = 8 WHERE feature_key = 'cinematic_creator';
UPDATE ai_feature_config SET href = '/audio-lab', icon_key = 'music', display_order = 9 WHERE feature_key = 'audio_lab';
UPDATE ai_feature_config SET href = '/support', icon_key = 'message-circle', display_order = 10 WHERE feature_key = 'support_chat';
UPDATE ai_feature_config SET href = '/brain', icon_key = 'brain', display_order = 2 WHERE feature_key = 'business_brain';
UPDATE ai_feature_config SET href = '/studio', icon_key = 'pen-tool', display_order = 5 WHERE feature_key = 'content_studio';
UPDATE ai_feature_config SET href = '/review', icon_key = 'file-search', display_order = 3 WHERE feature_key = 'document_review';
UPDATE ai_feature_config SET href = '/prompts', icon_key = 'book-open', display_order = 6 WHERE feature_key = 'prompt_library';
UPDATE ai_feature_config SET href = '/idea-auditor', icon_key = 'sparkles', display_order = 4 WHERE feature_key = 'idea_auditor';
