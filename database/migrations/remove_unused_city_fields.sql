-- Migration: Remove unused fields from city_partnerships table
-- This migration removes fields that are no longer used in the simplified city registration form

-- Remove unused columns from city_partnerships table
ALTER TABLE city_partnerships 
DROP COLUMN IF EXISTS partnership_goals,
DROP COLUMN IF EXISTS target_metrics,
DROP COLUMN IF EXISTS budget,
DROP COLUMN IF EXISTS timeline,
DROP COLUMN IF EXISTS special_initiatives,
DROP COLUMN IF EXISTS city_charter,
DROP COLUMN IF EXISTS government_id;

-- Add comment to document the change
COMMENT ON TABLE city_partnerships IS 'Simplified city partnerships table with only essential fields for streamlined registration process';
