#!/bin/bash

# External Services Setup Script for The Ties
# This script helps configure Supabase and Twilio services

set -e

echo "🔧 The Ties - External Services Setup"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if .env files exist
check_env_files() {
    print_status "Checking environment files..."
    
    if [ ! -f "backend/.env" ]; then
        print_warning "Backend .env file not found. Creating from template..."
        cp backend/env.example backend/.env
        print_success "Backend .env file created"
    else
        print_success "Backend .env file exists"
    fi
    
    if [ ! -f "mobile/.env" ]; then
        print_warning "Mobile .env file not found. Creating from template..."
        cp mobile/env.example mobile/.env
        print_success "Mobile .env file created"
    else
        print_success "Mobile .env file exists"
    fi
}

# Interactive setup for Supabase
setup_supabase() {
    echo ""
    print_status "Setting up Supabase configuration..."
    echo ""
    echo "Please provide your Supabase project details:"
    echo "(You can find these in your Supabase dashboard → Settings → API)"
    echo ""
    
    read -p "Supabase Project URL (https://xxx.supabase.co): " SUPABASE_URL
    read -p "Supabase Anon Key: " SUPABASE_ANON_KEY
    read -p "Supabase Service Role Key: " SUPABASE_SERVICE_ROLE_KEY
    
    if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_ANON_KEY" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
        print_error "All Supabase fields are required!"
        exit 1
    fi
    
    # Update backend .env
    sed -i.bak "s|SUPABASE_URL=.*|SUPABASE_URL=$SUPABASE_URL|" backend/.env
    sed -i.bak "s|SUPABASE_ANON_KEY=.*|SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY|" backend/.env
    sed -i.bak "s|SUPABASE_SERVICE_ROLE_KEY=.*|SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY|" backend/.env
    
    # Update mobile .env
    sed -i.bak "s|SUPABASE_URL=.*|SUPABASE_URL=$SUPABASE_URL|" mobile/.env
    sed -i.bak "s|SUPABASE_ANON_KEY=.*|SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY|" mobile/.env
    
    print_success "Supabase configuration updated!"
}

# Interactive setup for Twilio
setup_twilio() {
    echo ""
    print_status "Setting up Twilio configuration..."
    echo ""
    echo "Please provide your Twilio account details:"
    echo "(You can find these in your Twilio Console dashboard)"
    echo ""
    
    read -p "Twilio Account SID (AC...): " TWILIO_ACCOUNT_SID
    read -p "Twilio Auth Token: " TWILIO_AUTH_TOKEN
    read -p "Twilio Phone Number (+1234567890): " TWILIO_PHONE_NUMBER
    
    if [ -z "$TWILIO_ACCOUNT_SID" ] || [ -z "$TWILIO_AUTH_TOKEN" ] || [ -z "$TWILIO_PHONE_NUMBER" ]; then
        print_error "All Twilio fields are required!"
        exit 1
    fi
    
    # Update backend .env
    sed -i.bak "s|TWILIO_ACCOUNT_SID=.*|TWILIO_ACCOUNT_SID=$TWILIO_ACCOUNT_SID|" backend/.env
    sed -i.bak "s|TWILIO_AUTH_TOKEN=.*|TWILIO_AUTH_TOKEN=$TWILIO_AUTH_TOKEN|" backend/.env
    sed -i.bak "s|TWILIO_PHONE_NUMBER=.*|TWILIO_PHONE_NUMBER=$TWILIO_PHONE_NUMBER|" backend/.env
    
    print_success "Twilio configuration updated!"
}

# Generate JWT secret
generate_jwt_secret() {
    print_status "Generating JWT secret..."
    
    # Generate a random JWT secret
    JWT_SECRET=$(openssl rand -base64 32)
    
    # Update backend .env
    sed -i.bak "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" backend/.env
    
    print_success "JWT secret generated and updated!"
}

# Test connections
test_connections() {
    echo ""
    print_status "Testing service connections..."
    
    # Test Supabase connection
    print_status "Testing Supabase connection..."
    cd backend
    if npm run test:connection 2>/dev/null; then
        print_success "Supabase connection successful!"
    else
        print_warning "Supabase connection test not available. Please test manually."
    fi
    cd ..
    
    # Test Twilio connection
    print_status "Testing Twilio connection..."
    cd backend
    if npm run test:twilio 2>/dev/null; then
        print_success "Twilio connection successful!"
    else
        print_warning "Twilio connection test not available. Please test manually."
    fi
    cd ..
}

# Main setup function
main() {
    echo "This script will help you configure external services for The Ties."
    echo "Make sure you have:"
    echo "1. Created a Supabase project"
    echo "2. Created a Twilio account"
    echo "3. Have your credentials ready"
    echo ""
    
    read -p "Do you want to continue? (y/n): " -n 1 -r
    echo ""
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_status "Setup cancelled."
        exit 0
    fi
    
    # Check and create .env files
    check_env_files
    
    # Setup services
    setup_supabase
    setup_twilio
    generate_jwt_secret
    
    # Test connections
    test_connections
    
    echo ""
    print_success "External services setup completed!"
    echo ""
    echo "Next steps:"
    echo "1. Review the configuration in backend/.env and mobile/.env"
    echo "2. Start the backend: cd backend && npm run dev"
    echo "3. Test the API endpoints"
    echo "4. Check the EXTERNAL_SERVICES_SETUP.md guide for detailed instructions"
    echo ""
    print_warning "Remember to never commit .env files to version control!"
}

# Run main function
main

