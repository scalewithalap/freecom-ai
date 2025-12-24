-- Blog Enhancements Schema
-- Run this in Supabase SQL Editor AFTER blog_schema.sql

-- ============================================
-- BLOG AUTHORS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS blog_authors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  email TEXT,
  website TEXT,
  twitter TEXT,
  linkedin TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  post_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blog_authors_slug ON blog_authors(slug);
CREATE INDEX IF NOT EXISTS idx_blog_authors_active ON blog_authors(is_active);

-- Enable RLS
ALTER TABLE blog_authors ENABLE ROW LEVEL SECURITY;

-- Public can read active authors
DROP POLICY IF EXISTS "Active blog authors are publicly readable" ON blog_authors;
CREATE POLICY "Active blog authors are publicly readable" ON blog_authors
  FOR SELECT USING (is_active = true);

-- Service role can manage all authors
DROP POLICY IF EXISTS "Service role can manage blog_authors" ON blog_authors;
CREATE POLICY "Service role can manage blog_authors" ON blog_authors
  FOR ALL USING (true);

-- Update trigger
DROP TRIGGER IF EXISTS update_blog_authors_updated_at ON blog_authors;
CREATE TRIGGER update_blog_authors_updated_at
  BEFORE UPDATE ON blog_authors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- BLOG CATEGORIES TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS blog_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#6900FF', -- Hex color for badges
  icon TEXT, -- Lucide icon name
  display_order INTEGER DEFAULT 0,
  post_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blog_categories_slug ON blog_categories(slug);
CREATE INDEX IF NOT EXISTS idx_blog_categories_active ON blog_categories(is_active);

-- Enable RLS
ALTER TABLE blog_categories ENABLE ROW LEVEL SECURITY;

-- Public can read active categories
DROP POLICY IF EXISTS "Active blog categories are publicly readable" ON blog_categories;
CREATE POLICY "Active blog categories are publicly readable" ON blog_categories
  FOR SELECT USING (is_active = true);

-- Service role can manage all categories
DROP POLICY IF EXISTS "Service role can manage blog_categories" ON blog_categories;
CREATE POLICY "Service role can manage blog_categories" ON blog_categories
  FOR ALL USING (true);

-- Update trigger
DROP TRIGGER IF EXISTS update_blog_categories_updated_at ON blog_categories;
CREATE TRIGGER update_blog_categories_updated_at
  BEFORE UPDATE ON blog_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ENHANCE BLOG_POSTS TABLE
-- ============================================

-- Add new columns (use DO block for safety)
DO $$
BEGIN
  -- Multiple categories support
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'categories') THEN
    ALTER TABLE blog_posts ADD COLUMN categories TEXT[] DEFAULT '{}';
  END IF;
  
  -- Tags support (may already exist)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'tags') THEN
    ALTER TABLE blog_posts ADD COLUMN tags TEXT[] DEFAULT '{}';
  END IF;
  
  -- Author reference
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'author_id') THEN
    ALTER TABLE blog_posts ADD COLUMN author_id UUID REFERENCES blog_authors(id) ON DELETE SET NULL;
  END IF;
  
  -- SEO fields
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'meta_title') THEN
    ALTER TABLE blog_posts ADD COLUMN meta_title TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'meta_description') THEN
    ALTER TABLE blog_posts ADD COLUMN meta_description TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'og_image') THEN
    ALTER TABLE blog_posts ADD COLUMN og_image TEXT;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'canonical_url') THEN
    ALTER TABLE blog_posts ADD COLUMN canonical_url TEXT;
  END IF;
  
  -- Reading time (auto-calculated)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'reading_time') THEN
    ALTER TABLE blog_posts ADD COLUMN reading_time INTEGER DEFAULT 5;
  END IF;
  
  -- View tracking
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blog_posts' AND column_name = 'view_count') THEN
    ALTER TABLE blog_posts ADD COLUMN view_count INTEGER DEFAULT 0;
  END IF;
END $$;

-- Index for tags searching
CREATE INDEX IF NOT EXISTS idx_blog_posts_tags ON blog_posts USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_blog_posts_categories ON blog_posts USING GIN(categories);
CREATE INDEX IF NOT EXISTS idx_blog_posts_author ON blog_posts(author_id);

-- ============================================
-- NEWSLETTER SIGNUPS TABLE (for blog posts)
-- ============================================

CREATE TABLE IF NOT EXISTS blog_newsletter_signups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  post_id UUID REFERENCES blog_posts(id) ON DELETE SET NULL, -- Source post
  source TEXT DEFAULT 'blog', -- 'blog', 'footer', 'popup', etc.
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed BOOLEAN DEFAULT FALSE,
  confirmed_at TIMESTAMPTZ,
  unsubscribed BOOLEAN DEFAULT FALSE,
  unsubscribed_at TIMESTAMPTZ,
  UNIQUE(email)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blog_newsletter_email ON blog_newsletter_signups(email);
CREATE INDEX IF NOT EXISTS idx_blog_newsletter_post ON blog_newsletter_signups(post_id);
CREATE INDEX IF NOT EXISTS idx_blog_newsletter_subscribed ON blog_newsletter_signups(subscribed_at DESC);

-- Enable RLS
ALTER TABLE blog_newsletter_signups ENABLE ROW LEVEL SECURITY;

-- Service role can manage all signups
DROP POLICY IF EXISTS "Service role can manage blog_newsletter_signups" ON blog_newsletter_signups;
CREATE POLICY "Service role can manage blog_newsletter_signups" ON blog_newsletter_signups
  FOR ALL USING (true);

-- ============================================
-- SEED DEFAULT AUTHOR
-- ============================================

INSERT INTO blog_authors (slug, name, bio, avatar_url, website) VALUES
(
  'zero-headache',
  'Zero Headache',
  'We help entrepreneurs build better products faster, with less stress and more clarity.',
  NULL,
  'https://zeroheadache.com'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================
-- SEED DEFAULT BLOG CATEGORIES
-- ============================================

INSERT INTO blog_categories (slug, name, description, color, display_order) VALUES
('business', 'Business', 'Business strategy and growth tips', '#CB0000', 1),
('ai', 'AI & Automation', 'AI tools and automation strategies', '#6900FF', 2),
('productivity', 'Productivity', 'Work smarter, not harder', '#00CB00', 3),
('marketing', 'Marketing', 'Digital marketing and growth hacking', '#FF6B00', 4),
('development', 'Development', 'Technical guides and tutorials', '#0066FF', 5)
ON CONFLICT (slug) DO NOTHING;
