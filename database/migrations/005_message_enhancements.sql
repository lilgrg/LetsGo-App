-- Message enhancements for real-time features
-- Add columns for read receipts and typing indicators

-- Add read_by array column to track who has read the message
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS read_by UUID[],
ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

-- Create index for better performance on read receipts
CREATE INDEX IF NOT EXISTS idx_messages_read_by ON messages USING GIN (read_by);
CREATE INDEX IF NOT EXISTS idx_messages_read_at ON messages (read_at);

-- Add function to check if user has read message
CREATE OR REPLACE FUNCTION has_user_read_message(p_message_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM messages 
    WHERE id = p_message_id 
      AND p_user_id = ANY(read_by)
  );
END;
$ LANGUAGE plpgsql;

-- Add function to get unread message count for user
CREATE OR REPLACE FUNCTION get_unread_message_count(p_user_id UUID)
RETURNS INTEGER AS $
DECLARE
  unread_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO unread_count
  FROM messages
  WHERE recipient_id = p_user_id
    AND is_read = FALSE;
    
  RETURN COALESCE(unread_count, 0);
END;
$ LANGUAGE plpgsql;

-- Create table for message reactions
CREATE TABLE IF NOT EXISTS message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  reaction VARCHAR(10) NOT NULL, -- Emoji or reaction type
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(message_id, user_id, reaction)
);

-- Create indexes for message reactions
CREATE INDEX IF NOT EXISTS idx_message_reactions_message ON message_reactions (message_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_user ON message_reactions (user_id);
CREATE INDEX IF NOT EXISTS idx_message_reactions_reaction ON message_reactions (reaction);

-- Add reply_to_message_id column to messages table for threaded conversations
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS reply_to_message_id UUID REFERENCES messages(id) ON DELETE SET NULL;

-- Create index for message replies
CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON messages (reply_to_message_id);

-- Add function to get message reactions count
CREATE OR REPLACE FUNCTION get_message_reactions_count(p_message_id UUID)
RETURNS TABLE (
  reaction VARCHAR(10),
  count BIGINT
) AS $
BEGIN
  RETURN QUERY
  SELECT 
    mr.reaction,
    COUNT(*) as count
  FROM message_reactions mr
  WHERE mr.message_id = p_message_id
  GROUP BY mr.reaction
  ORDER BY count DESC;
END;
$ LANGUAGE plpgsql;

-- Add comments for documentation
COMMENT ON COLUMN messages.read_by IS 'Array of user IDs who have read this message';
COMMENT ON COLUMN messages.read_at IS 'Timestamp when message was marked as read';
COMMENT ON COLUMN messages.reply_to_message_id IS 'ID of the message this is a reply to';
COMMENT ON TABLE message_reactions IS 'User reactions to messages';
COMMENT ON COLUMN message_reactions.reaction IS 'Emoji or reaction type';
COMMENT ON FUNCTION has_user_read_message(UUID, UUID) IS 'Check if a specific user has read a message';
COMMENT ON FUNCTION get_unread_message_count(UUID) IS 'Get count of unread messages for a user';
COMMENT ON FUNCTION get_message_reactions_count(UUID) IS 'Get reaction counts for a message';