-- Partnership Database Schema
-- This file contains all the database tables needed for B2B and City partnerships

-- Employer Partnerships Table
CREATE TABLE IF NOT EXISTS employer_partnerships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name VARCHAR(255) NOT NULL,
    industry VARCHAR(100) NOT NULL,
    company_size VARCHAR(50) NOT NULL,
    website VARCHAR(255),
    description TEXT,
    contact_name VARCHAR(255) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(20),
    job_title VARCHAR(100) NOT NULL,
    department VARCHAR(100),
    program_type VARCHAR(50) DEFAULT 'wellness',
    employee_count INTEGER DEFAULT 0,
    budget DECIMAL(10,2),
    start_date DATE,
    business_license VARCHAR(100),
    tax_id VARCHAR(50),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'active', 'suspended')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Employer Subscriptions Table
CREATE TABLE IF NOT EXISTS employer_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employer_partnerships(id) ON DELETE CASCADE,
    plan_id VARCHAR(50) NOT NULL DEFAULT 'wellness_program',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'suspended', 'past_due')),
    employee_count INTEGER DEFAULT 0,
    monthly_rate DECIMAL(5,2) DEFAULT 5.00,
    next_billing_date DATE,
    auto_renew BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Payment Methods Table
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employer_partnerships(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL DEFAULT 'card',
    last4 VARCHAR(4),
    brand VARCHAR(20),
    expiry_month INTEGER,
    expiry_year INTEGER,
    stripe_payment_method_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Billing History Table
CREATE TABLE IF NOT EXISTS billing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employer_partnerships(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    description TEXT,
    invoice_id VARCHAR(255),
    stripe_charge_id VARCHAR(255),
    status VARCHAR(20) DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'failed', 'refunded')),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Invitation Codes Table
CREATE TABLE IF NOT EXISTS invitation_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employer_partnerships(id) ON DELETE CASCADE,
    code VARCHAR(20) UNIQUE NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_count INTEGER DEFAULT 0,
    max_uses INTEGER DEFAULT 100,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Employee Invitations Table
CREATE TABLE IF NOT EXISTS employee_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employer_partnerships(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    employee_email VARCHAR(255) NOT NULL,
    employee_name VARCHAR(255) NOT NULL,
    department VARCHAR(100),
    role VARCHAR(50),
    custom_message TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    invitation_code VARCHAR(20),
    sent_at TIMESTAMP DEFAULT NOW(),
    responded_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Employer Wellness Metrics Table
CREATE TABLE IF NOT EXISTS employer_wellness (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id UUID REFERENCES employer_partnerships(id) ON DELETE CASCADE,
    wellness_score INTEGER DEFAULT 0 CHECK (wellness_score >= 0 AND wellness_score <= 100),
    employee_engagement DECIMAL(5,2) DEFAULT 0,
    healthcare_cost_savings DECIMAL(10,2) DEFAULT 0,
    productivity_improvement DECIMAL(5,2) DEFAULT 0,
    retention_rate DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- User Engagement Table (for tracking employee engagement)
CREATE TABLE IF NOT EXISTS user_engagement (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    engagement_score INTEGER DEFAULT 0 CHECK (engagement_score >= 0 AND engagement_score <= 100),
    hangouts_attended INTEGER DEFAULT 0,
    hangouts_hosted INTEGER DEFAULT 0,
    last_active TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- City Partnerships Table (Simplified)
CREATE TABLE IF NOT EXISTS city_partnerships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_name VARCHAR(255) NOT NULL,
    state VARCHAR(100) NOT NULL,
    country VARCHAR(100) DEFAULT 'United States',
    population INTEGER NOT NULL,
    mayor_name VARCHAR(255),
    city_website VARCHAR(255),
    contact_name VARCHAR(255) NOT NULL,
    contact_title VARCHAR(100) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(20),
    department VARCHAR(100),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'active', 'suspended')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- City Health Metrics Table
CREATE TABLE IF NOT EXISTS city_health_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID REFERENCES city_partnerships(id) ON DELETE CASCADE,
    loneliness_index INTEGER DEFAULT 0 CHECK (loneliness_index >= 0 AND loneliness_index <= 100),
    public_health_score INTEGER DEFAULT 0 CHECK (public_health_score >= 0 AND public_health_score <= 100),
    community_engagement DECIMAL(5,2) DEFAULT 0,
    social_connections_count INTEGER DEFAULT 0,
    local_business_support DECIMAL(5,2) DEFAULT 0,
    volunteer_participation DECIMAL(5,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- City Health Metrics Details Table
CREATE TABLE IF NOT EXISTS city_health_metrics_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID REFERENCES city_partnerships(id) ON DELETE CASCADE,
    metric_name VARCHAR(100) NOT NULL,
    metric_description TEXT,
    metric_value DECIMAL(10,2) NOT NULL,
    metric_unit VARCHAR(20),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Local Businesses Table
CREATE TABLE IF NOT EXISTS local_businesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID REFERENCES city_partnerships(id) ON DELETE CASCADE,
    business_name VARCHAR(255) NOT NULL,
    business_type VARCHAR(100) NOT NULL,
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    partnership_status BOOLEAN DEFAULT false,
    contact_person VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- City Events Table
CREATE TABLE IF NOT EXISTS city_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID REFERENCES city_partnerships(id) ON DELETE CASCADE,
    event_name VARCHAR(255) NOT NULL,
    event_description TEXT,
    event_date DATE NOT NULL,
    expected_attendees INTEGER DEFAULT 0,
    venue VARCHAR(255),
    event_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Local Venues Table
CREATE TABLE IF NOT EXISTS local_venues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID REFERENCES city_partnerships(id) ON DELETE CASCADE,
    venue_name VARCHAR(255) NOT NULL,
    venue_type VARCHAR(100) NOT NULL,
    address TEXT,
    capacity INTEGER DEFAULT 0,
    amenities JSONB,
    contact_info JSONB,
    availability_schedule JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Add employer_id and city_id to existing users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS employer_id UUID REFERENCES employer_partnerships(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS city_id UUID REFERENCES city_partnerships(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS department VARCHAR(100),
ADD COLUMN IF NOT EXISTS job_title VARCHAR(100),
ADD COLUMN IF NOT EXISTS neighborhood VARCHAR(100),
ADD COLUMN IF NOT EXISTS age INTEGER CHECK (age >= 18 AND age <= 120);

-- Add city_id to existing hangouts table
ALTER TABLE hangouts 
ADD COLUMN IF NOT EXISTS city_id UUID REFERENCES city_partnerships(id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_employer_partnerships_status ON employer_partnerships(status);
CREATE INDEX IF NOT EXISTS idx_employer_partnerships_contact_email ON employer_partnerships(contact_email);
CREATE INDEX IF NOT EXISTS idx_employer_subscriptions_employer_id ON employer_subscriptions(employer_id);
CREATE INDEX IF NOT EXISTS idx_payment_methods_employer_id ON payment_methods(employer_id);
CREATE INDEX IF NOT EXISTS idx_billing_history_employer_id ON billing_history(employer_id);
CREATE INDEX IF NOT EXISTS idx_invitation_codes_code ON invitation_codes(code);
CREATE INDEX IF NOT EXISTS idx_invitation_codes_employer_id ON invitation_codes(employer_id);
CREATE INDEX IF NOT EXISTS idx_employee_invitations_employer_id ON employee_invitations(employer_id);
CREATE INDEX IF NOT EXISTS idx_employee_invitations_status ON employee_invitations(status);
CREATE INDEX IF NOT EXISTS idx_user_engagement_user_id ON user_engagement(user_id);
CREATE INDEX IF NOT EXISTS idx_city_partnerships_status ON city_partnerships(status);
CREATE INDEX IF NOT EXISTS idx_city_partnerships_city_name ON city_partnerships(city_name);
CREATE INDEX IF NOT EXISTS idx_city_health_metrics_city_id ON city_health_metrics(city_id);
CREATE INDEX IF NOT EXISTS idx_local_businesses_city_id ON local_businesses(city_id);
CREATE INDEX IF NOT EXISTS idx_city_events_city_id ON city_events(city_id);
CREATE INDEX IF NOT EXISTS idx_local_venues_city_id ON local_venues(city_id);
CREATE INDEX IF NOT EXISTS idx_users_employer_id ON users(employer_id);
CREATE INDEX IF NOT EXISTS idx_users_city_id ON users(city_id);
CREATE INDEX IF NOT EXISTS idx_hangouts_city_id ON hangouts(city_id);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_employer_partnerships_updated_at BEFORE UPDATE ON employer_partnerships FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employer_subscriptions_updated_at BEFORE UPDATE ON employer_subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payment_methods_updated_at BEFORE UPDATE ON payment_methods FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_invitations_updated_at BEFORE UPDATE ON employee_invitations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_engagement_updated_at BEFORE UPDATE ON user_engagement FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_city_partnerships_updated_at BEFORE UPDATE ON city_partnerships FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_local_businesses_updated_at BEFORE UPDATE ON local_businesses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_city_events_updated_at BEFORE UPDATE ON city_events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_local_venues_updated_at BEFORE UPDATE ON local_venues FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing
INSERT INTO employer_partnerships (
    id, company_name, industry, company_size, website, description,
    contact_name, contact_email, contact_phone, job_title, department,
    program_type, employee_count, budget, start_date, business_license, tax_id, status
) VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    'TechCorp Inc.',
    'Technology',
    '201-500',
    'https://techcorp.com',
    'Leading technology company focused on innovation and employee wellness.',
    'Sarah Johnson',
    'sarah.johnson@techcorp.com',
    '(555) 123-4567',
    'HR Director',
    'Human Resources',
    'wellness',
    150,
    5000.00,
    '2025-02-01',
    'BL-2024-001',
    '12-3456789',
    'active'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO employer_subscriptions (
    employer_id, plan_id, status, employee_count, monthly_rate, next_billing_date, auto_renew
) VALUES (
    '550e8400-e29b-41d4-a716-446655440001',
    'wellness_program',
    'active',
    150,
    5.00,
    '2025-02-15',
    true
) ON CONFLICT DO NOTHING;

INSERT INTO city_partnerships (
    id, city_name, state, country, population, mayor_name, city_website,
    contact_name, contact_title, contact_email, contact_phone, department,
    status
) VALUES (
    '550e8400-e29b-41d4-a716-446655440002',
    'Austin',
    'Texas',
    'United States',
    978908,
    'Steve Adler',
    'https://austintexas.gov',
    'Maria Rodriguez',
    'Deputy Mayor',
    'maria.rodriguez@austintexas.gov',
    '(512) 974-2000',
    'Mayor\'s Office',
    'active'
) ON CONFLICT (id) DO NOTHING;

-- Update some existing users to have employer and city associations
UPDATE users SET 
    employer_id = '550e8400-e29b-41d4-a716-446655440001',
    department = 'Engineering',
    job_title = 'Software Engineer',
    neighborhood = 'Downtown',
    age = 28
WHERE id = '550e8400-e29b-41d4-a716-446655440000';

-- Insert sample engagement data
INSERT INTO user_engagement (user_id, engagement_score, hangouts_attended, hangouts_hosted, last_active)
VALUES (
    '550e8400-e29b-41d4-a716-446655440000',
    85,
    12,
    3,
    NOW() - INTERVAL '2 days'
) ON CONFLICT (user_id) DO NOTHING;

-- Insert sample city health metrics
INSERT INTO city_health_metrics (
    city_id, loneliness_index, public_health_score, community_engagement,
    social_connections_count, local_business_support, volunteer_participation
) VALUES (
    '550e8400-e29b-41d4-a716-446655440002',
    35,
    78,
    72.5,
    1250,
    68.3,
    45.2
) ON CONFLICT DO NOTHING;
