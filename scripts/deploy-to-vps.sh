#!/bin/bash

# Deployment script for TheTies backend to VPS server
# This script should be run from the backend directory

set -e  # Exit on any error

echo "🚀 Starting TheTies backend deployment to VPS server..."

# Check if Docker and Docker Compose are installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Check if we're in the correct directory
if [ ! -f docker-compose.prod.yml ]; then
    echo "❌ docker-compose.prod.yml not found. Please run this script from the backend directory."
    exit 1
fi

# Check if production environment file exists
if [ ! -f .env.prod ]; then
    echo "❌ .env.prod file not found."
    echo "📋 Please create .env.prod with all required environment variables."
    exit 1
fi

echo "✅ Prerequisites check passed."

# Load environment variables
source .env.prod

# Build and start the services
echo "🔨 Building and starting backend services with Docker Compose..."
docker-compose -f docker-compose.prod.yml up -d --build

echo "⏳ Waiting for services to start..."
sleep 30

# Check if services are running
echo "🔍 Checking service status..."
docker-compose -f docker-compose.prod.yml ps

echo "✅ Backend deployment completed successfully!"

echo ""
echo "📋 Useful commands after deployment:"
echo "   - Check logs: docker-compose -f docker-compose.prod.yml logs -f"
echo "   - Restart services: docker-compose -f docker-compose.prod.yml restart"
echo "   - Stop services: docker-compose -f docker-compose.prod.yml down"
echo "   - Execute backend commands: docker-compose -f docker-compose.prod.yml exec backend [command]"
echo ""
echo "🔐 Security notes:"
echo "   - Ensure firewall is configured to only allow necessary ports (80, 443)"
echo "   - SSL certificates should be properly configured in nginx.prod.conf"
echo "   - Update the server_name in nginx.prod.conf with your actual domain"
echo ""
echo "📱 Mobile App Configuration:"
echo "   - Update your mobile app's API_BASE_URL to point to https://yourdomain.com/api"
echo "   - Ensure your mobile app connects to this deployed backend"