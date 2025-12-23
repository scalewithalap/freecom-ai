-- Blog post tags and categories enhancement
-- Run this in Supabase SQL Editor

-- Add tags array column to blog_posts
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Create index for tag filtering
CREATE INDEX IF NOT EXISTS idx_blog_posts_tags ON blog_posts USING GIN(tags);

-- Add reading_time column (pre-calculated)
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS reading_time INTEGER DEFAULT 5;

---

-- Shareable wishlists table
CREATE TABLE IF NOT EXISTS shareable_wishlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  share_code TEXT UNIQUE NOT NULL,
  product_ids UUID[] NOT NULL,
  title TEXT DEFAULT 'My Wishlist',
  expires_at TIMESTAMPTZ,
  views INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wishlists_code ON shareable_wishlists(share_code);
CREATE INDEX IF NOT EXISTS idx_wishlists_user ON shareable_wishlists(user_id);

---

-- Customer segments table
CREATE TABLE IF NOT EXISTS customer_segments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT UNIQUE NOT NULL,
  tags TEXT[] DEFAULT '{}',
  lifetime_value DECIMAL DEFAULT 0,
  order_count INTEGER DEFAULT 0,
  last_purchase_at TIMESTAMPTZ,
  first_purchase_at TIMESTAMPTZ,
  is_subscriber BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_segments_tags ON customer_segments USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_segments_ltv ON customer_segments(lifetime_value DESC);

---

-- Email campaigns table
CREATE TABLE IF NOT EXISTS email_campaigns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  preview_text TEXT,
  content TEXT NOT NULL,
  segment TEXT NOT NULL DEFAULT 'all', -- 'subscribers', 'inactive', 'vip', 'all'
  status TEXT DEFAULT 'draft', -- 'draft', 'scheduled', 'sent'
  recipients_count INTEGER DEFAULT 0,
  opens_count INTEGER DEFAULT 0,
  clicks_count INTEGER DEFAULT 0,
  scheduled_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status ON email_campaigns(status);
