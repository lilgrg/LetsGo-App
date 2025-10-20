#!/bin/bash

echo "🚀 Setting up The Ties development environment..."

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

# Check if Node.js is installed
check_node() {
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_success "Node.js is installed: $NODE_VERSION"
        
        # Check if version is >= 18
        NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1 | sed 's/v//')
        if [ "$NODE_MAJOR" -lt 18 ]; then
            print_warning "Node.js version 18 or higher is recommended. Current: $NODE_VERSION"
        fi
    else
        print_error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
        exit 1
    fi
}

# Check if npm is installed
check_npm() {
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_success "npm is installed: $NPM_VERSION"
    else
        print_error "npm is not installed. Please install npm."
        exit 1
    fi
}

# Check if React Native CLI is installed
check_react_native() {
    if command -v react-native &> /dev/null; then
        RN_VERSION=$(react-native --version)
        print_success "React Native CLI is installed: $RN_VERSION"
    else
        print_warning "React Native CLI is not installed. Installing globally..."
        npm install -g react-native-cli
        print_success "React Native CLI installed"
    fi
}

# Check if CocoaPods is installed (for iOS)
check_cocoapods() {
    if command -v pod &> /dev/null; then
        POD_VERSION=$(pod --version)
        print_success "CocoaPods is installed: $POD_VERSION"
    else
        print_warning "CocoaPods is not installed. Please install CocoaPods for iOS development:"
        print_warning "sudo gem install cocoapods"
    fi
}

# Check if Android SDK is installed
check_android_sdk() {
    if [ -n "$ANDROID_HOME" ]; then
        print_success "Android SDK is configured: $ANDROID_HOME"
    else
        print_warning "Android SDK is not configured. Please set ANDROID_HOME environment variable."
    fi
}

# Install backend dependencies
setup_backend() {
    print_status "Setting up backend dependencies..."
    cd ../backend
    
    if [ ! -f "package.json" ]; then
        print_error "package.json not found in backend directory"
        return 1
    fi
    
    npm install
    if [ $? -eq 0 ]; then
        print_success "Backend dependencies installed"
    else
        print_error "Failed to install backend dependencies"
        return 1
    fi
    
    cd ../scripts
}

# Install mobile dependencies
setup_mobile() {
    print_status "Setting up mobile dependencies..."
    cd ../mobile
    
    if [ ! -f "package.json" ]; then
        print_error "package.json not found in mobile directory"
        return 1
    fi
    
    npm install
    if [ $? -eq 0 ]; then
        print_success "Mobile dependencies installed"
    else
        print_error "Failed to install mobile dependencies"
        return 1
    fi
    
    cd ../scripts
}

# Create environment files
setup_env_files() {
    print_status "Setting up environment files..."
    
    # Backend .env
    if [ ! -f "../backend/.env" ]; then
        cp ../backend/env.example ../backend/.env
        print_success "Created backend/.env from template"
        print_warning "Please update backend/.env with your actual configuration values"
    else
        print_warning "backend/.env already exists"
    fi
    
    # Mobile .env
    if [ ! -f "../mobile/.env" ]; then
        cp ../mobile/env.example ../mobile/.env
        print_success "Created mobile/.env from template"
        print_warning "Please update mobile/.env with your actual configuration values"
    else
        print_warning "mobile/.env already exists"
    fi
}

# Create logs directory
setup_logs() {
    print_status "Creating logs directory..."
    mkdir -p ../backend/logs
    print_success "Logs directory created"
}

# Main setup function
main() {
    echo "🏗️  The Ties Development Environment Setup"
    echo "=========================================="
    
    # Check prerequisites
    print_status "Checking prerequisites..."
    check_node
    check_npm
    check_react_native
    check_cocoapods
    check_android_sdk
    
    # Setup projects
    print_status "Setting up projects..."
    setup_backend
    setup_mobile
    
    # Setup environment
    setup_env_files
    setup_logs
    
    echo ""
    echo "🎉 Development environment setup complete!"
    echo ""
    echo "Next steps:"
    echo "1. Update environment files with your configuration:"
    echo "   - backend/.env"
    echo "   - mobile/.env"
    echo ""
    echo "2. Set up your Supabase project:"
    echo "   - Create a new project at https://supabase.com"
    echo "   - Update SUPABASE_URL and SUPABASE_ANON_KEY in .env files"
    echo ""
    echo "3. Start development:"
    echo "   - Backend: cd backend && npm run dev"
    echo "   - Mobile: cd mobile && npm start"
    echo ""
    echo "4. For iOS development:"
    echo "   - cd mobile/ios && pod install"
    echo "   - npm run ios"
    echo ""
    echo "5. For Android development:"
    echo "   - npm run android"
    echo ""
    echo "Happy coding! 🚀"
}

# Run main function
main
