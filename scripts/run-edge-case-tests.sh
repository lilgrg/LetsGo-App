#!/bin/bash

# Edge Case Test Runner Script
# Runs comprehensive edge case tests for The Ties app

set -e

echo "🧪 Starting Edge Case Tests for The Ties App"
echo "=============================================="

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

# Function to run tests with error handling
run_tests() {
    local test_type=$1
    local test_path=$2
    local description=$3
    
    print_status "Running $description..."
    
    if [ -d "$test_path" ] || [ -f "$test_path" ]; then
        if npm test -- "$test_path" --verbose --coverage; then
            print_success "$description completed successfully"
        else
            print_error "$description failed"
            return 1
        fi
    else
        print_warning "$description skipped - test file not found: $test_path"
    fi
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

# Install dependencies if needed
print_status "Checking dependencies..."
if [ ! -d "node_modules" ]; then
    print_status "Installing dependencies..."
    npm install
fi

# Backend dependencies
if [ ! -d "backend/node_modules" ]; then
    print_status "Installing backend dependencies..."
    cd backend && npm install && cd ..
fi

# Mobile dependencies
if [ ! -d "mobile/node_modules" ]; then
    print_status "Installing mobile dependencies..."
    cd mobile && npm install && cd ..
fi

echo ""
print_status "Starting Edge Case Test Suite..."
echo "======================================"

# Track test results
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Function to run test and track results
run_and_track() {
    local test_type=$1
    local test_path=$2
    local description=$3
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    if run_tests "$test_type" "$test_path" "$description"; then
        PASSED_TESTS=$((PASSED_TESTS + 1))
    else
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

echo ""
print_status "🔐 Authentication Edge Case Tests"
echo "----------------------------------------"

# Backend Authentication Tests
run_and_track "backend" "backend/tests/unit/auth-edge-cases.test.js" "Backend Authentication Edge Cases"

# Mobile Authentication Tests
run_and_track "mobile" "mobile/tests/unit/auth-edge-cases.test.js" "Mobile Authentication Edge Cases"

echo ""
print_status "📍 Location Services Edge Case Tests"
echo "------------------------------------------"

# Mobile Location Tests
run_and_track "mobile" "mobile/tests/unit/location-edge-cases.test.js" "Mobile Location Services Edge Cases"

echo ""
print_status "💬 Real-time Features Edge Case Tests"
echo "-------------------------------------------"

# Mobile Real-time Tests
run_and_track "mobile" "mobile/tests/unit/realtime-edge-cases.test.js" "Mobile Real-time Features Edge Cases"

echo ""
print_status "👥 Social Features Edge Case Tests"
echo "----------------------------------------"

# Mobile Social Tests (if they exist)
run_and_track "mobile" "mobile/tests/unit/social-edge-cases.test.js" "Mobile Social Features Edge Cases"

echo ""
print_status "🛡️ Safety & Moderation Edge Case Tests"
echo "-------------------------------------------"

# Mobile Safety Tests (if they exist)
run_and_track "mobile" "mobile/tests/unit/safety-edge-cases.test.js" "Mobile Safety & Moderation Edge Cases"

echo ""
print_status "💰 Payment & Subscription Edge Case Tests"
echo "-----------------------------------------------"

# Mobile Payment Tests (if they exist)
run_and_track "mobile" "mobile/tests/unit/payment-edge-cases.test.js" "Mobile Payment & Subscription Edge Cases"

echo ""
print_status "📱 Mobile App Edge Case Tests"
echo "----------------------------------"

# Mobile App Tests (if they exist)
run_and_track "mobile" "mobile/tests/unit/mobile-edge-cases.test.js" "Mobile App Edge Cases"

echo ""
print_status "🔧 Integration Edge Case Tests"
echo "-----------------------------------"

# Backend Integration Tests
run_and_track "backend" "backend/tests/integration" "Backend Integration Edge Cases"

# Mobile Integration Tests
run_and_track "mobile" "mobile/tests/integration" "Mobile Integration Edge Cases"

echo ""
print_status "🚀 End-to-End Edge Case Tests"
echo "---------------------------------"

# Backend E2E Tests
run_and_track "backend" "backend/tests/e2e" "Backend End-to-End Edge Cases"

# Mobile E2E Tests
run_and_track "mobile" "mobile/tests/e2e" "Mobile End-to-End Edge Cases"

echo ""
echo "=============================================="
print_status "Edge Case Test Suite Complete"
echo "=============================================="

echo ""
print_status "📊 Test Results Summary:"
echo "Total Tests: $TOTAL_TESTS"
print_success "Passed: $PASSED_TESTS"
if [ $FAILED_TESTS -gt 0 ]; then
    print_error "Failed: $FAILED_TESTS"
else
    print_success "Failed: $FAILED_TESTS"
fi

# Calculate success rate
if [ $TOTAL_TESTS -gt 0 ]; then
    SUCCESS_RATE=$((PASSED_TESTS * 100 / TOTAL_TESTS))
    print_status "Success Rate: $SUCCESS_RATE%"
    
    if [ $SUCCESS_RATE -ge 90 ]; then
        print_success "Excellent test coverage! 🎉"
    elif [ $SUCCESS_RATE -ge 80 ]; then
        print_warning "Good test coverage, but could be improved."
    elif [ $SUCCESS_RATE -ge 70 ]; then
        print_warning "Fair test coverage, needs improvement."
    else
        print_error "Poor test coverage, significant work needed."
    fi
fi

echo ""
print_status "🎯 Edge Case Testing Recommendations:"
echo "1. Focus on critical authentication and security edge cases"
echo "2. Test location services with various coordinate scenarios"
echo "3. Verify real-time features handle network interruptions"
echo "4. Test social features with edge case user interactions"
echo "5. Validate safety systems with malicious input scenarios"
echo "6. Test payment flows with various failure conditions"
echo "7. Verify mobile app behavior on different devices/platforms"

echo ""
print_status "📝 Next Steps:"
echo "1. Review failed tests and fix issues"
echo "2. Add missing edge case tests for uncovered scenarios"
echo "3. Implement automated test runs in CI/CD pipeline"
echo "4. Set up test monitoring and alerting"
echo "5. Regular test maintenance and updates"

# Exit with appropriate code
if [ $FAILED_TESTS -gt 0 ]; then
    print_error "Some tests failed. Please review and fix issues."
    exit 1
else
    print_success "All tests passed! 🚀"
    exit 0
fi
