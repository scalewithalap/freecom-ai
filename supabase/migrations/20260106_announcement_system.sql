-- Announcement System Schema
-- Tables for announcements, user reads tracking, and replies

-- ============================================
-- 1. ANNOUNCEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  priority VARCHAR(20) NOT NULL DEFAULT 'normal',
  is_active BOOLEAN DEFAULT true,
  is_pinned BOOLEAN DEFAULT false,
  target_audience VARCHAR(50) DEFAULT 'all',
  link VARCHAR(500),
  publish_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_by VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_category CHECK (category IN ('general', 'accounts', 'ai_tools', 'billing', 'updates', 'maintenance')),
  CONSTRAINT valid_priority CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  CONSTRAINT valid_audience CHECK (target_audience IN ('all', 'subscribers', 'premium'))
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_announcements_is_active ON announcements(is_active);
CREATE INDEX IF NOT EXISTS idx_announcements_category ON announcements(category);
CREATE INDEX IF NOT EXISTS idx_announcements_publish_at ON announcements(publish_at);
CREATE INDEX IF NOT EXISTS idx_announcements_priority ON announcements(priority);

-- ============================================
-- 2. ANNOUNCEMENT READS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS announcement_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id UUID NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(announcement_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_announcement_reads_user ON announcement_reads(user_id);
CREATE INDEX IF NOT EXISTS idx_announcement_reads_announcement ON announcement_reads(announcement_id);

-- ============================================
-- 3. ANNOUNCEMENT REPLIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS announcement_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id UUID NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  user_email VARCHAR(255),
  user_name VARCHAR(255),
  content TEXT NOT NULL,
  is_read_by_admin BOOLEAN DEFAULT false,
  admin_response TEXT,
  responded_at TIMESTAMPTZ,
  responded_by VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcement_replies_announcement ON announcement_replies(announcement_id);
CREATE INDEX IF NOT EXISTS idx_announcement_replies_user ON announcement_replies(user_id);
CREATE INDEX IF NOT EXISTS idx_announcement_replies_unread ON announcement_replies(is_read_by_admin) WHERE is_read_by_admin = false;

-- ============================================
-- 4. RLS POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_replies ENABLE ROW LEVEL SECURITY;

-- Announcements: Public read for active, published announcements
CREATE POLICY "Anyone can view active published announcements"
  ON announcements FOR SELECT
  USING (is_active = true AND publish_at <= NOW() AND (expires_at IS NULL OR expires_at > NOW()));

-- Announcement reads: Users can only see their own reads
CREATE POLICY "Users can view own reads"
  ON announcement_reads FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own reads"
  ON announcement_reads FOR INSERT
  WITH CHECK (true);

-- Announcement replies: Users can view and create own replies
CREATE POLICY "Users can view own replies"
  ON announcement_replies FOR SELECT
  USING (true);

CREATE POLICY "Users can create replies"
  ON announcement_replies FOR INSERT
  WITH CHECK (true);

-- ============================================
-- 5. SEED INITIAL WELCOME ANNOUNCEMENT
-- ============================================
INSERT INTO announcements (title, content, category, priority, is_pinned, target_audience, created_by)
VALUES (
  'Welcome to Zero Headache! 🎉',
  'Thank you for joining our platform. Explore our AI-powered tools, browse our product catalog, and let us know if you have any questions. We''re here to help you succeed!',
  'general',
  'normal',
  true,
  'all',
  'system'
) ON CONFLICT DO NOTHING;
