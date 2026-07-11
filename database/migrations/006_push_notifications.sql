-- Add push notification support to users table

-- Add push_token column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS push_token TEXT;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_users_push_token ON users (push_token);

-- Add function to update user push token
CREATE OR REPLACE FUNCTION update_user_push_token(p_user_id UUID, p_push_token TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE users 
  SET push_token = p_push_token,
      updated_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Add function to remove user push token (when user logs out or unregisters)
CREATE OR REPLACE FUNCTION remove_user_push_token(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE users 
  SET push_token = NULL,
      updated_at = NOW()
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Add comments for documentation
COMMENT ON COLUMN users.push_token IS 'Expo push token for notifications';
COMMENT ON FUNCTION update_user_push_token(UUID, TEXT) IS 'Update user push token';
COMMENT ON FUNCTION remove_user_push_token(UUID) IS 'Remove user push token';