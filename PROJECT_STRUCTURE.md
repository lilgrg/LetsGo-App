# The Ties - Project Structure and Files

## Root Directory

### Directories
- `.github/` - Contains GitHub-specific configurations like issue templates and workflows
- `backend/` - Node.js/Express API server codebase
- `database/` - Database migrations and seed files for Supabase
- `docs/` - Documentation files including PRD, Product Specification, and Strategic Analysis
- `mobile/` - React Native mobile application codebase
- `node_modules/` - Project dependencies installed via npm
- `scripts/` - Development and setup scripts
- `test-app/` - Test application directory
- `tests/` - Test files for the project

### Configuration Files
- `.env` - Environment variables for local development
- `.env_production` - Production environment configuration
- `.env.backup` - Backup of environment variables
- `.eslintrc.cjs` - ESLint configuration for linting code
- `.gitignore` - Specifies files and directories to ignore in Git

### Docker & Nginx
- `docker-compose.prod.yml` - Production Docker Compose configuration
- `docker-compose.yml` - Development Docker Compose configuration
- `nginx.conf` - Development Nginx configuration
- `nginx.prod.conf` - Production Nginx configuration

### Documentation & Planning Files
- `APP_COMPLETION_ASSESSMENT.md` - Assessment of app completion status
- `CHEMISTRY_QUIZ_ROADMAP.md` - Roadmap for chemistry quiz feature
- `FREEMIUM_MODEL_TEST_RESULTS.md` - Results of freemium model tests
- `INFRASTRUCTURE_PLAN.md` - Infrastructure planning document
- `MESSAGING_FIX_README.md` - Documentation for messaging fixes
- `PARTNERSHIP_COMPLETION_SUMMARY.md` - Summary of partnership completion
- `PARTNERSHIP_IMPLEMENTATION_SUMMARY.md` - Summary of partnership implementation
- `PRD_IMPLEMENTATION_ANALYSIS.md` - Analysis of PRD implementation
- `PRODUCTION_READINESS_PLAN.md` - Production readiness planning
- `PROJECT_CLEANUP_SUMMARY.md` - Summary of project cleanup activities
- `QUICK_START_PRODUCTION.md` - Quick start guide for production
- `README.md` - Main project documentation and setup instructions

### Package Management
- `package-lock.json` - Lock file for npm dependencies
- `package.json` - Project metadata and dependencies

## Backend Directory (`/backend`)

### Directories
- `src/` - Source code for the API server
  - `api/` - API routes and controllers
    - `v1/` - Version 1 of the API
  - `config/` - Configuration files (database, environment, etc.)
  - `middleware/` - Express middleware functions
  - `models/` - Database models (currently only User.js)
  - `services/` - Business logic services
  - `uploads/` - File upload handling
  - `utils/` - Utility functions
- `database/` - Additional database-related files specific to backend
- `logs/` - Log files for the application
- `node_modules/` - Backend-specific dependencies
- `scripts/` - Backend-specific scripts
- `tests/` - Backend test files
- `uploads/` - Uploaded files storage

### Configuration Files
- `.env` - Backend-specific environment variables
- `env.example` - Template for backend environment variables
- `Dockerfile` - Docker configuration for backend
- `.eslintrc.cjs` - Backend ESLint configuration
- `.gitignore` - Backend-specific Git ignore rules

### Scripts & Tools
- `add-safety-features.js` - Script to add safety features
- `apply-safety-migration.js` - Applies safety-related database migrations
- `babel.config.js` - Babel configuration for transpilation
- `check_user.js` - Script to check user data
- `check-database-schema.js` - Verifies database schema
- `check-shared-hangouts.js` - Checks shared hangouts
- `check-users-hangouts-final.js` - Final check script for user hangouts
- `check-users-hangouts.js` - Checks user hangout associations
- `create-test-user.js` - Creates test user accounts
- `create-user-safety-view.js` - Creates safety-related database views
- `jest.config.js` - Jest testing configuration
- `server.log` - Server log file
- `simulate-hangout-attendance.js` - Simulates hangout attendance
- `simulate-hangouts-attendance.js` - Simulates hangouts attendance
- `start-dev.sh` - Shell script to start development server
- `switch-env.sh` - Script to switch between environments
- `test-connections.js` - Tests various connections
- `test-existing-user-token.js` - Tests existing user tokens
- `test-image.jpg` - Test image file
- `test-messages-endpoint-raw.js` - Raw endpoint test for messages
- `test-messages-endpoint.js` - Test for messages endpoint
- `test-messages-functionality.js` - Tests messaging functionality
- `test-messaging-functionality.js` - Tests messaging functionality
- `test-token.js` - Token testing script

### Main Files
- `server.js` - Main server entry point
- `package.json` - Backend dependencies and scripts

## Mobile Directory (`/mobile`)

### Directories
- `src/` - Source code for mobile app
  - `assets/` - App assets (images, icons, etc.)
  - `components/` - Reusable UI components
  - `config/` - Configuration files
  - `context/` - React context providers
  - `design/` - Design system components
  - `examples/` - Example components or screens
  - `hooks/` - Custom React hooks
  - `navigation/` - Navigation setup and configuration
  - `schemas/` - Validation schemas
  - `screens/` - App screens organized by functionality
  - `services/` - API service functions
  - `store/` - State management
  - `test/` - Test utilities for mobile
  - `theme/` - Theme configuration
  - `utils/` - Utility functions
- `assets/` - Additional mobile app assets
- `ios/` - iOS-specific files and configuration
- `node_modules/` - Mobile-specific dependencies
- `scripts/` - Mobile-specific scripts
- `supabase/` - Supabase configuration for mobile
- `tests/` - Mobile test files
- `TheTiesNative/` - Additional mobile build files

### Component Directories
- `Avatar/` - Avatar-related components
- `Badge/` - Badge components
- `Button/` - Button components
- `Card/` - Card components
- `DateTimePicker/` - Date and time picker components
- `Filters/` - Filter components
- `Form/` - Form components
- `forms/` - Form-related components
- `HangoutCard/` - Hangout card components
- `Header/` - Header components
- `Input/` - Input components
- `LocationPicker/` - Location picker components
- `Map/` - Map components
- `Modal/` - Modal components
- `Modals/` - Modal components
- `Navigation/` - Navigation components
- `Picker/` - Picker components
- `ProgressBar/` - Progress bar components
- `Section/` - Section components
- `Sheet/` - Sheet components
- `Slider/` - Slider components
- `StableTextInput/` - Stable text input components
- `Stepper/` - Stepper components
- `Switch/` - Switch components
- `Toast/` - Toast components

### Screen Directories
- `Admin/` - Admin-related screens
- `Analytics/` - Analytics screens
- `Auth/` - Authentication screens
- `Chat/` - Chat screens
- `Circles/` - Circles feature screens
- `Debug/` - Debug screens
- `Hangouts/` - Hangouts feature screens
- `Location/` - Location-related screens
- `Notifications/` - Notification screens
- `Nudges/` - Nudges feature screens
- `Onboarding/` - Onboarding screens
- `Partnerships/` - Partnership screens
- `Privacy/` - Privacy screens
- `Profile/` - Profile screens
- `Progress/` - Progress tracking screens
- `ProgressTracker/` - Progress tracker screens
- `Quiz/` - Quiz feature screens
- `Reports/` - Reports screens
- `Safety/` - Safety feature screens
- `Search/` - Search screens
- `Security/` - Security screens
- `Settings/` - Settings screens
- `Social/` - Social feature screens
- `Squads/` - Squads feature screens
- `Subscription/` - Subscription screens
- `User/` - User-related screens
- `VoiceIntro/` - Voice intro screens

### Configuration Files
- `.env` - Mobile-specific environment variables
- `env.example` - Template for mobile environment variables
- `.eslintrc.js` - Mobile ESLint configuration
- `.gitignore` - Mobile-specific Git ignore rules
- `app.json` - Expo app configuration
- `babel.config.js` - Babel configuration for mobile
- `metro.config.js` - Metro bundler configuration
- `package.json` - Mobile dependencies and scripts
- `tailwind.config.js` - Tailwind CSS configuration
- `tsconfig.json` - TypeScript configuration

### Scripts & Tools
- `App.js` - Main mobile application component
- `App.test.js` - Main mobile app tests
- `comprehensive-test.js` - Comprehensive tests for mobile
- `index.js` - Mobile application entry point
- `jest.config.js` - Jest configuration for mobile
- `setup-supabase.sh` - Shell script to setup Supabase for mobile
- `test-screens.js` - Tests for mobile screens

## Database Directory (`/database`)

### Directories
- `migrations/` - Database migration files for schema changes
- `seeds/` - Database seed files for test data

## Documentation Directory (`/docs`)

- `PRD.md` - Product Requirements Document
- `ProductSpecification.md` - Product specification document
- `README.md` - Documentation README
- `StrategicAnalysis.md` - Strategic analysis document

## Scripts Directory (`/scripts`)

- `deploy-production.sh` - Production deployment script
- `run-edge-case-tests.sh` - Script to run edge case tests
- `setup-dev.sh` - Development environment setup script
- `setup-external-services.sh` - Setup script for external services
- `setup-production.sh` - Production environment setup script