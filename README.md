f# The Ties - Development Setup

A platonic friendship app designed to help adults make real, local connections through safe, structured group hangouts.

## 🚀 Quick Start

### Prerequisites

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **npm** - Comes with Node.js
- **React Native CLI** - `npm install -g react-native-cli`
- **CocoaPods** (iOS) - `sudo gem install cocoapods`
- **Android SDK** (Android) - Set `ANDROID_HOME` environment variable

### Automated Setup

Run the setup script to automatically install dependencies and configure the environment:

```bash
cd the-ties/scripts
./setup-dev.sh
```

### Manual Setup

#### 1. Backend Setup

```bash
cd backend
npm install
cp env.example .env
# Update .env with your configuration
npm run dev
```

#### 2. Mobile Setup

```bash
cd mobile
npm install
cp env.example .env
# Update .env with your configuration
npm start
```

#### 3. iOS Setup (macOS only)

```bash
cd mobile/ios
pod install
cd ..
npm run ios
```

#### 4. Android Setup

```bash
npm run android
```

## 🏗️ Project Structure

```
the-ties/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── api/v1/         # API routes and controllers
│   │   ├── config/         # Configuration files
│   │   ├── models/         # Database models
│   │   ├── middleware/     # Express middleware
│   │   └── utils/          # Utility functions
│   ├── tests/              # Backend tests
│   └── package.json
├── mobile/                 # React Native app
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── screens/        # App screens
│   │   ├── navigation/     # Navigation setup
│   │   ├── services/       # API services
│   │   ├── store/          # State management
│   │   └── utils/          # Utility functions
│   ├── tests/              # Mobile tests
│   └── package.json
├── database/               # Database migrations and seeds
├── docs/                   # Documentation
├── scripts/                # Development scripts
└── README.md
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Server Configuration
NODE_ENV=development
PORT=5000

# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=the-ties-voice-files

# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key

# JWT Configuration
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
```

#### Mobile (.env)
```env
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key

# API Configuration
API_BASE_URL=http://localhost:5000

# Feature Flags
ENABLE_VOICE_INTRO=true
ENABLE_PUSH_NOTIFICATIONS=true
ENABLE_LOCATION_SERVICES=true
```

## 🛠️ Development Commands

### Backend

```bash
cd backend

# Development
npm run dev          # Start development server with nodemon
npm start           # Start production server

# Testing
npm test            # Run tests
npm run test:watch  # Run tests in watch mode
npm run test:coverage # Run tests with coverage

# Database
npm run migrate     # Run database migrations
npm run seed        # Seed database with test data

# Linting
npm run lint        # Run ESLint
npm run lint:fix    # Fix ESLint issues
```

### Mobile

```bash
cd mobile

# Development
npm start           # Start Metro bundler
npm run android     # Run on Android
npm run ios         # Run on iOS

# Testing
npm test            # Run tests
npm run test:watch  # Run tests in watch mode
npm run test:coverage # Run tests with coverage

# Utilities
npm run clean       # Clean build cache
npm run reset-cache # Reset Metro cache

# Linting
npm run lint        # Run ESLint
npm run lint:fix    # Fix ESLint issues
```

## 🗄️ Database Setup

### Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Get your project URL and API keys
3. Update environment variables in both `.env` files
4. Run the database migrations:

```bash
cd backend
npm run migrate
npm run seed
```

### Database Schema

Key tables:
- `users` - User accounts and authentication
- `profiles` - User profiles with voice intros
- `hangouts` - Group hangout events
- `hangout_attendees` - RSVP tracking
- `circles` - Interest-based groups
- `nudges` - Follow-up prompts
- `reports` - Safety reports
- `premium_subscriptions` - Subscription management

## 🔐 Authentication

The app uses Supabase Auth with phone number verification:

1. User enters phone number
2. SMS verification code sent
3. Code verification creates user session
4. JWT token stored for API requests

## 📱 Mobile Development

### iOS Setup (macOS only)


1. Install Xcode from App Store
2. Install CocoaPods: `sudo gem install cocoapods`
3. Install iOS dependencies: `cd mobile/ios && pod install`
4. Run: `npm run ios`

### Android Setup

1. Install Android Studio
2. Set up Android SDK
3. Set `ANDROID_HOME` environment variable
4. Run: `npm run android`

## 🧪 Testing

### Backend Testing

```bash
cd backend
npm test                    # Run all tests
npm run test:unit          # Run unit tests only
npm run test:integration   # Run integration tests only
npm run test:e2e           # Run end-to-end tests
```

### Mobile Testing

```bash
cd mobile
npm test                    # Run all tests
npm run test:unit          # Run unit tests only
npm run test:integration   # Run integration tests only
npm run test:e2e           # Run end-to-end tests
```

## 🚀 Deployment

### Backend Deployment

1. Set up production environment variables
2. Build the application: `npm run build`
3. Deploy to your hosting platform (Vercel, Heroku, etc.)

### Mobile Deployment

#### iOS
1. Configure iOS signing in Xcode
2. Build for App Store: `npm run build:ios`
3. Upload to App Store Connect

#### Android
1. Generate signed APK: `npm run build:android`
2. Upload to Google Play Console

## 📚 Documentation

- [Product Requirements Document](./docs/PRD.md)
- [Product Specification](./docs/ProductSpecification.md)
- [Strategic Analysis](./docs/StrategicAnalysis.md)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues:

1. Check the [troubleshooting guide](./docs/TROUBLESHOOTING.md)
2. Search existing [GitHub issues](https://github.com/your-org/the-ties/issues)
3. Create a new issue with detailed information

## 🎯 Roadmap

- [ ] MVP Launch (October 2025)
- [ ] Voice Intro Feature
- [ ] Group Hangout System
- [ ] Safety & Reporting System
- [ ] Premium Subscription
- [ ] B2B Wellness Program

---

**Happy coding! 🚀**
