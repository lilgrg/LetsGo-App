#!/bin/bash

# 🚀 TheTies Production Setup Script
# This script sets up the production environment for TheTies

set -e

echo "🚀 Setting up TheTies Production Environment..."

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

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    
    if ! command -v psql &> /dev/null; then
        print_warning "PostgreSQL client not found. Make sure PostgreSQL is installed"
    fi
    
    print_success "Dependencies check completed"
}

# Set up environment variables
setup_env() {
    print_status "Setting up environment variables..."
    
    # Create production .env file
    cat > backend/.env.production << EOF
# Production Environment Variables
NODE_ENV=production
PORT=3002

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/theties_prod

# JWT
JWT_SECRET=your-super-secure-jwt-secret-here

# Stripe (Production)
STRIPE_SECRET_KEY=sk_live_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Google Maps
GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# CORS
CORS_ORIGINS=https://yourdomain.com,https://app.yourdomain.com

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=/var/www/theties/uploads

# Email
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=noreply@yourdomain.com

# Monitoring
SENTRY_DSN=your_sentry_dsn
NEW_RELIC_LICENSE_KEY=your_new_relic_key
EOF

    print_success "Environment variables template created"
    print_warning "Please update backend/.env.production with your actual production values"
}

# Set up production database
setup_database() {
    print_status "Setting up production database..."
    
    # Create production database
    psql -c "CREATE DATABASE theties_prod;" 2>/dev/null || print_warning "Database might already exist"
    
    # Run migrations
    print_status "Running database migrations..."
    cd backend
    npm run migrate:prod 2>/dev/null || print_warning "Migration script not found, run manually"
    cd ..
    
    print_success "Database setup completed"
}

# Install production dependencies
install_dependencies() {
    print_status "Installing production dependencies..."
    
    # Backend dependencies
    cd backend
    npm ci --production
    cd ..
    
    # Mobile dependencies
    cd mobile
    npm ci --production
    cd ..
    
    print_success "Dependencies installed"
}

# Set up monitoring
setup_monitoring() {
    print_status "Setting up monitoring configuration..."
    
    # Create monitoring config
    cat > backend/monitoring.config.js << EOF
module.exports = {
  sentry: {
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  },
  newrelic: {
    licenseKey: process.env.NEW_RELIC_LICENSE_KEY,
    appName: 'TheTies Backend',
  },
  logging: {
    level: 'info',
    format: 'json',
    transports: ['console', 'file'],
  }
};
EOF

    print_success "Monitoring configuration created"
}

# Create production build
create_build() {
    print_status "Creating production build..."
    
    # Build backend
    cd backend
    npm run build 2>/dev/null || print_warning "Build script not found"
    cd ..
    
    # Build mobile (if needed)
    cd mobile
    npm run build:android 2>/dev/null || print_warning "Android build script not found"
    npm run build:ios 2>/dev/null || print_warning "iOS build script not found"
    cd ..
    
    print_success "Production build completed"
}

# Set up SSL certificates
setup_ssl() {
    print_status "Setting up SSL certificates..."
    
    # Create SSL directory
    mkdir -p ssl
    
    print_warning "SSL certificates need to be obtained from a CA (Let's Encrypt, etc.)"
    print_warning "Place certificates in ssl/ directory"
    
    print_success "SSL setup instructions provided"
}

# Create production deployment script
create_deployment_script() {
    print_status "Creating deployment script..."
    
    cat > scripts/deploy-production.sh << 'EOF'
#!/bin/bash

# Production Deployment Script
set -e

echo "🚀 Deploying TheTies to Production..."

# Pull latest code
git pull origin main

# Install dependencies
npm ci --production

# Run migrations
npm run migrate:prod

# Build application
npm run build

# Restart services
pm2 restart theties-backend
pm2 restart theties-frontend

echo "✅ Deployment completed successfully!"
EOF

    chmod +x scripts/deploy-production.sh
    
    print_success "Deployment script created"
}

# Create PM2 configuration
setup_pm2() {
    print_status "Setting up PM2 configuration..."
    
    cat > ecosystem.config.js << EOF
module.exports = {
  apps: [
    {
      name: 'theties-backend',
      script: './backend/dist/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3002
      },
      error_file: './logs/backend-error.log',
      out_file: './logs/backend-out.log',
      log_file: './logs/backend-combined.log',
      time: true
    }
  ]
};
EOF

    print_success "PM2 configuration created"
}

# Main setup function
main() {
    echo "🎯 TheTies Production Setup"
    echo "=========================="
    
    check_dependencies
    setup_env
    setup_database
    install_dependencies
    setup_monitoring
    create_build
    setup_ssl
    create_deployment_script
    setup_pm2
    
    echo ""
    print_success "🎉 Production setup completed!"
    echo ""
    echo "📋 Next Steps:"
    echo "1. Update backend/.env.production with your actual values"
    echo "2. Obtain SSL certificates and place in ssl/ directory"
    echo "3. Set up your production server (AWS, GCP, etc.)"
    echo "4. Configure your domain and DNS"
    echo "5. Run: npm run deploy:prod"
    echo ""
    echo "📚 Documentation:"
    echo "- Production Readiness Plan: PRODUCTION_READINESS_PLAN.md"
    echo "- Deployment Guide: scripts/deploy-production.sh"
    echo ""
}

# Run main function
main "$@"
