-- Blog Posts Table Schema
-- Run this in Supabase SQL Editor

-- ============================================
-- BLOG POSTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT,
  content TEXT, -- Rich text HTML content
  featured_image TEXT,
  category TEXT,
  author TEXT DEFAULT 'Zero Headache',
  is_published BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published ON blog_posts(is_published);
CREATE INDEX IF NOT EXISTS idx_blog_posts_featured ON blog_posts(is_featured);
CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON blog_posts(published_at DESC);

-- Enable RLS
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;

-- Public can only read published posts
DROP POLICY IF EXISTS "Published blog posts are publicly readable" ON blog_posts;
CREATE POLICY "Published blog posts are publicly readable" ON blog_posts
  FOR SELECT USING (is_published = true);

-- Service role can manage all posts
DROP POLICY IF EXISTS "Service role can manage blog_posts" ON blog_posts;
CREATE POLICY "Service role can manage blog_posts" ON blog_posts
  FOR ALL USING (true);

-- Update trigger
DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON blog_posts;
CREATE TRIGGER update_blog_posts_updated_at
  BEFORE UPDATE ON blog_posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- SEED SAMPLE BLOG POSTS (Optional)
-- ============================================

INSERT INTO blog_posts (slug, title, excerpt, content, category, author, is_published, is_featured, published_at) VALUES
(
  'mvp-validation-framework',
  'The 5-Step MVP Validation Framework That Saved Me $50K',
  'Learn how to validate your product idea before writing a single line of code. This framework has helped thousands of founders avoid costly mistakes.',
  '<h1>The 5-Step MVP Validation Framework</h1><p>Starting a new product is exciting, but diving in without validation is risky. Here''s the framework I use:</p><h2>Step 1: Problem Validation</h2><p>Before building anything, make sure the problem exists. Talk to at least 10 potential customers.</p><h2>Step 2: Solution Interview</h2><p>Present your proposed solution and gauge interest. Look for strong reactions—lukewarm means no.</p><h2>Step 3: Price Test</h2><p>Would they pay for this? Ask directly. If they hesitate, your value prop needs work.</p><h2>Step 4: Build a Landing Page</h2><p>Create a simple page describing your solution. Collect emails to measure demand.</p><h2>Step 5: Pre-sell</h2><p>The ultimate validation: get people to pay before you build. Use a waitlist with a deposit.</p><hr/><p>This framework has saved me countless hours and thousands of dollars. Use it before starting your next project.</p>',
  'business',
  'Zero Headache',
  true,
  true,
  NOW()
),
(
  'ai-tools-for-entrepreneurs',
  '10 AI Tools Every Entrepreneur Should Be Using in 2025',
  'Stop wasting time on repetitive tasks. These AI tools will 10x your productivity and help you focus on what matters most.',
  '<h1>10 AI Tools Every Entrepreneur Should Be Using</h1><p>AI is no longer optional—it''s essential. Here are the tools I use daily:</p><h2>1. Claude (for writing & reasoning)</h2><p>The best AI for nuanced writing and complex problem-solving.</p><h2>2. ChatGPT (for quick tasks)</h2><p>Great for brainstorming and quick answers.</p><h2>3. Midjourney (for visuals)</h2><p>Generate stunning images for social media and marketing.</p><h2>4. Notion AI (for organization)</h2><p>Summarize notes, generate content, and organize your second brain.</p><h2>5. Otter.ai (for meetings)</h2><p>Never take notes again—Otter transcribes and summarizes meetings.</p><hr/><p>Start with 2-3 of these and gradually add more as needed.</p>',
  'ai',
  'Zero Headache',
  true,
  true,
  NOW()
),
(
  'productivity-system-for-founders',
  'The Productivity System That Helped Me Ship 3 Products in 90 Days',
  'Forget complex productivity frameworks. This simple system focuses on one thing: actual execution.',
  '<h1>The Productivity System for Founders</h1><p>I shipped 3 products in 90 days using this simple system:</p><h2>The Core Principle</h2><p>Every day, identify your <strong>ONE</strong> most important task. Do it first.</p><h2>The System</h2><h3>Morning Block (3 hours)</h3><ul><li>No email, no Slack</li><li>Work on your ONE thing</li><li>Deep focus only</li></ul><h3>Afternoon Block (2 hours)</h3><ul><li>Meetings and calls</li><li>Email and communication</li><li>Admin tasks</li></ul><h3>Evening Block (1 hour)</h3><ul><li>Planning for tomorrow</li><li>Review progress</li><li>Learn something new</li></ul><hr/><p>The key isn''t doing more—it''s doing what matters.</p>',
  'productivity',
  'Zero Headache',
  true,
  false,
  NOW()
)
ON CONFLICT (slug) DO NOTHING;
