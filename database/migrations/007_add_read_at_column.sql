-- Add read_at column to messages table
-- This migration adds the missing read_at column for proper read receipt tracking

-- Add the read_at column to messages table
ALTER TABLE messages 
ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_read_at ON messages (read_at);

-- Update existing messages that are already marked as read
-- Set their read_at timestamp to when they were likely read
UPDATE messages 
SET read_at = created_at 
WHERE is_read = true AND read_at IS NULL;

-- Add comments for documentation
COMMENT ON COLUMN messages.read_at IS 'Timestamp when message was marked as read';

-- Verification query - check that column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'messages' AND column_name = 'read_at';