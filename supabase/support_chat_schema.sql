-- ============================================
-- SUPPORT CHAT SCHEMA
-- Real-time chat for premium subscribers
-- Run this SQL in Supabase SQL Editor
-- ============================================

-- ============================================
-- SUPPORT CONVERSATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  
  -- Conversation metadata
  subject TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed', 'pending')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  
  -- Assignment
  assigned_admin_id TEXT, -- Clerk ID of assigned admin
  
  -- Timestamps
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SUPPORT MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
  
  -- Sender info
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer', 'admin')),
  sender_id TEXT NOT NULL, -- Clerk ID for both customer and admin
  sender_name TEXT,
  
  -- Message content
  content TEXT NOT NULL,
  
  -- Read status
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SUPPORT ATTACHMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS support_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
  
  -- File info
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  storage_path TEXT NOT NULL, -- Path in Supabase Storage
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_support_conversations_customer ON support_conversations(customer_id);
CREATE INDEX IF NOT EXISTS idx_support_conversations_status ON support_conversations(status);
CREATE INDEX IF NOT EXISTS idx_support_conversations_last_message ON support_conversations(last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_messages_conversation ON support_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_created ON support_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_attachments_message ON support_attachments(message_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE support_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_attachments ENABLE ROW LEVEL SECURITY;

-- Service role can manage all tables
DROP POLICY IF EXISTS "Service role can manage support_conversations" ON support_conversations;
CREATE POLICY "Service role can manage support_conversations" ON support_conversations
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage support_messages" ON support_messages;
CREATE POLICY "Service role can manage support_messages" ON support_messages
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Service role can manage support_attachments" ON support_attachments;
CREATE POLICY "Service role can manage support_attachments" ON support_attachments
  FOR ALL USING (true);

-- ============================================
-- UPDATE TRIGGERS
-- ============================================
DROP TRIGGER IF EXISTS update_support_conversations_updated_at ON support_conversations;
CREATE TRIGGER update_support_conversations_updated_at
  BEFORE UPDATE ON support_conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNCTION: Update conversation last_message_at
-- ============================================
CREATE OR REPLACE FUNCTION update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE support_conversations
  SET last_message_at = NEW.created_at, updated_at = NOW()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_conversation_on_message ON support_messages;
CREATE TRIGGER update_conversation_on_message
  AFTER INSERT ON support_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_last_message();

-- ============================================
-- STORAGE BUCKET FOR CHAT ATTACHMENTS
-- ============================================
-- Run this separately or via Supabase dashboard:
-- INSERT INTO storage.buckets (id, name, public) 
-- VALUES ('chat-attachments', 'chat-attachments', false);
