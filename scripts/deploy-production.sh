#!/bin/bash

# 🚀 TheTies Production Deployment Script
set -e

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

# Check if required environment variables are set
check_env() {
    print_status "Checking environment variables..."
    
    if [ -z "$PROD_HOST" ]; then
        print_error "PROD_HOST environment variable is not set"
        exit 1
    fi
    
    if [ -z "$PROD_USER" ]; then
        print_error "PROD_USER environment variable is not set"
        exit 1
    fi
    
    print_success "Environment variables check passed"
}

# Build and push Docker image
build_and_push() {
    print_status "Building and pushing Docker image..."
    
    # Build image
    docker build -t theties-backend:latest ./backend
    
    # Tag for registry (update with your actual registry)
    docker tag theties-backend:latest ghcr.io/your-org/theties:latest
    
    # Push to registry (update with your actual registry)
    docker push ghcr.io/your-org/theties:latest
    
    print_success "Docker image built and pushed successfully"
}

# Deploy to production server
deploy_to_production() {
    print_status "Deploying to production server..."
    
    ssh $PROD_USER@$PROD_HOST << 'EOF'
        cd /opt/theties
        
        echo "🔄 Pulling latest Docker image..."
        docker-compose -f docker-compose.prod.yml pull
        
        echo "🚀 Deploying application..."
        docker-compose -f docker-compose.prod.yml up -d
        
        echo "🧹 Cleaning up old images..."
        docker system prune -f
        
        echo "📊 Checking service status..."
        docker-compose -f docker-compose.prod.yml ps
        
        echo "✅ Deployment completed!"
EOF
    
    print_success "Deployment to production completed"
}

# Run database migrations
run_migrations() {
    print_status "Running database migrations..."
    
    ssh $PROD_USER@$PROD_HOST << 'EOF'
        cd /opt/theties
        docker-compose -f docker-compose.prod.yml exec backend npm run migrate:prod
EOF
    
    print_success "Database migrations completed"
}

# Health check
health_check() {
    print_status "Performing health check..."
    
    # Wait for services to start
    sleep 30
    
    # Check if API is responding
    if curl -f http://$PROD_HOST/health > /dev/null 2>&1; then
        print_success "Health check passed - API is responding"
    else
        print_error "Health check failed - API is not responding"
        exit 1
    fi
}

# Rollback function
rollback() {
    print_warning "Rolling back to previous version..."
    
    ssh $PROD_USER@$PROD_HOST << 'EOF'
        cd /opt/theties
        
        # Get previous image tag
        PREVIOUS_TAG=$(docker images --format "table {{.Tag}}" | grep -v "latest" | head -1)
        
        if [ -n "$PREVIOUS_TAG" ]; then
            echo "🔄 Rolling back to $PREVIOUS_TAG..."
            docker-compose -f docker-compose.prod.yml down
            docker-compose -f docker-compose.prod.yml up -d
            echo "✅ Rollback completed!"
        else
            echo "❌ No previous version found for rollback"
        fi
EOF
}

# Main deployment function
main() {
    echo "🚀 TheTies Production Deployment"
    echo "================================"
    
    # Parse command line arguments
    case "${1:-deploy}" in
        "deploy")
            check_env
            print_warning "Make sure to update your domain in nginx.prod.conf before deployment"
            build_and_push
            deploy_to_production
            run_migrations
            health_check
            print_success "🎉 Deployment completed successfully!"
            ;;
        "rollback")
            rollback
            ;;
        "health")
            health_check
            ;;
        *)
            echo "Usage: $0 [deploy|rollback|health]"
            echo "  deploy   - Deploy to production (default)"
            echo "  rollback - Rollback to previous version"
            echo "  health   - Check application health"
            exit 1
            ;;
    esac
}

# Run main function
main "$@"
