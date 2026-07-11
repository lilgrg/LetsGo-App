-- Performance Optimization Indexes
-- These indexes will significantly improve query performance

-- User search optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_display_name_gin 
ON users USING gin(to_tsvector('english', display_name));

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_bio_gin 
ON users USING gin(to_tsvector('english', bio));

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_location_spatial 
ON users USING gist(location);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_age_gender 
ON users(age, gender) WHERE is_active = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_last_seen 
ON users(last_seen DESC) WHERE is_active = true;

-- Hangout search optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_title_gin 
ON hangouts USING gin(to_tsvector('english', title));

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_description_gin 
ON hangouts USING gin(to_tsvector('english', description));

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_location_spatial 
ON hangouts USING gist(location);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_start_time_status 
ON hangouts(start_time, status) WHERE status = 'active';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_category_status 
ON hangouts(category, status) WHERE status = 'active';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_host_id 
ON hangouts(host_id);

-- Message optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_conversation_time 
ON messages(sender_id, recipient_id, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_messages_recipient_time 
ON messages(recipient_id, created_at DESC);

-- Friendship optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_friendships_user_status 
ON friendships(user_id, status);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_friendships_friend_status 
ON friendships(friend_id, status);

-- Hangout attendees optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangout_attendees_hangout_user 
ON hangout_attendees(hangout_id, user_id);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangout_attendees_user_status 
ON hangout_attendees(user_id, status);

-- Report optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reports_reported_user 
ON reports(reported_user_id, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_reports_reporter_user 
ON reports(reporter_user_id, created_at DESC);

-- Partnership optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_employer_partnerships_status 
ON employer_partnerships(status, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_city_partnerships_status 
ON city_partnerships(status, created_at DESC);

-- Subscription optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subscriptions_user_status 
ON subscriptions(user_id, status);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_subscriptions_status_next_billing 
ON subscriptions(status, next_billing_date) WHERE status = 'active';

-- Analytics optimization
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_engagement_user_date 
ON user_engagement(user_id, date DESC);

-- Composite indexes for common query patterns
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_active_location_age 
ON users(is_active, location, age) WHERE is_active = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_active_start_time_category 
ON hangouts(status, start_time, category) WHERE status = 'active';

-- Partial indexes for better performance
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_users_verified_active 
ON users(created_at DESC) WHERE is_verified = true AND is_active = true;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_hangouts_upcoming 
ON hangouts(start_time) WHERE status = 'active' AND start_time > NOW();

-- Update table statistics for better query planning
ANALYZE users;
ANALYZE hangouts;
ANALYZE messages;
ANALYZE friendships;
ANALYZE hangout_attendees;
ANALYZE reports;
ANALYZE employer_partnerships;
ANALYZE city_partnerships;
ANALYZE subscriptions;
ANALYZE user_engagement;
