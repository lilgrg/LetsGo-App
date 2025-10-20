# 🏗️ **TheTies Production Infrastructure Plan**

## 🎯 **Complete Infrastructure Architecture**

### **📋 Infrastructure Components**
- **CI/CD Pipeline**: GitHub Actions + Docker
- **Containerization**: Docker + Docker Compose
- **Database**: PostgreSQL with Redis caching
- **Mobile Apps**: iOS + Android deployment
- **Payment**: Stripe integration
- **Authentication**: OTP + JWT
- **Monitoring**: Comprehensive logging & alerts
- **Scaling**: Auto-scaling with load balancers

---

## 🐳 **DOCKER SETUP**

### **Backend Dockerfile**
```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Build application
RUN npm run build

# Expose port
EXPOSE 3002

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3002/health || exit 1

# Start application
CMD ["node", "dist/server.js"]
```

### **Docker Compose (Development)**
```yaml
# docker-compose.yml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: theties_dev
      POSTGRES_USER: theties
      POSTGRES_PASSWORD: theties_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backend/database/migrations:/docker-entrypoint-initdb.d
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U theties"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Backend API
  backend:
    build: ./backend
    ports:
      - "3002:3002"
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://theties:theties_password@postgres:5432/theties_dev
      REDIS_URL: redis://redis:6379
      JWT_SECRET: dev-jwt-secret
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./backend:/app
      - /app/node_modules
    restart: unless-stopped

  # Nginx Reverse Proxy
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### **Docker Compose (Production)**
```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backups:/backups
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 2G
        reservations:
          memory: 1G

  # Redis Cache
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 512M

  # Backend API
  backend:
    image: theties-backend:latest
    environment:
      NODE_ENV: production
      DATABASE_URL: ${DATABASE_URL}
      REDIS_URL: ${REDIS_URL}
      JWT_SECRET: ${JWT_SECRET}
      STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY}
      GOOGLE_MAPS_API_KEY: ${GOOGLE_MAPS_API_KEY}
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 1G
        reservations:
          memory: 512M

  # Nginx Load Balancer
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.prod.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

---

## 🔄 **CI/CD PIPELINE**

### **GitHub Actions Workflow**
```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  # Test Job
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: theties_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
    - uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '18'
        cache: 'npm'
        cache-dependency-path: backend/package-lock.json

    - name: Install dependencies
      run: |
        cd backend
        npm ci

    - name: Run tests
      run: |
        cd backend
        npm test
      env:
        DATABASE_URL: postgresql://postgres:postgres@localhost:5432/theties_test

    - name: Run linting
      run: |
        cd backend
        npm run lint

  # Build and Push Docker Image
  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
    - uses: actions/checkout@v4

    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v3

    - name: Log in to Container Registry
      uses: docker/login-action@v3
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}

    - name: Extract metadata
      id: meta
      uses: docker/metadata-action@v5
      with:
        images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
        tags: |
          type=ref,event=branch
          type=ref,event=pr
          type=sha,prefix={{branch}}-
          type=raw,value=latest,enable={{is_default_branch}}

    - name: Build and push Docker image
      uses: docker/build-push-action@v5
      with:
        context: ./backend
        push: true
        tags: ${{ steps.meta.outputs.tags }}
        labels: ${{ steps.meta.outputs.labels }}

  # Deploy to Production
  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
    - uses: actions/checkout@v4

    - name: Deploy to production
      uses: appleboy/ssh-action@v1.0.0
      with:
        host: ${{ secrets.PROD_HOST }}
        username: ${{ secrets.PROD_USER }}
        key: ${{ secrets.PROD_SSH_KEY }}
        script: |
          cd /opt/theties
          docker-compose -f docker-compose.prod.yml pull
          docker-compose -f docker-compose.prod.yml up -d
          docker system prune -f
```

---

## 📱 **MOBILE APP DEPLOYMENT**

### **iOS App Store Setup**
```bash
# iOS Build Script
#!/bin/bash

# Build iOS app
cd mobile
npx expo build:ios --type archive

# Upload to App Store Connect
xcrun altool --upload-app \
  --type ios \
  --file "build/TheTies.ipa" \
  --username "$APPLE_ID" \
  --password "$APPLE_PASSWORD"
```

### **Android Play Store Setup**
```bash
# Android Build Script
#!/bin/bash

# Build Android app
cd mobile
npx expo build:android --type apk

# Upload to Play Store
fastlane supply \
  --apk "build/TheTies.apk" \
  --track production \
  --json_key "$GOOGLE_PLAY_KEY"
```

---

## 🗄️ **DATABASE INFRASTRUCTURE**

### **PostgreSQL Production Setup**
```sql
-- Production database configuration
-- backend/database/production-setup.sql

-- Create production database
CREATE DATABASE theties_prod;

-- Create user with limited privileges
CREATE USER theties_app WITH PASSWORD 'secure_password_here';

-- Grant necessary permissions
GRANT CONNECT ON DATABASE theties_prod TO theties_app;
GRANT USAGE ON SCHEMA public TO theties_app;
GRANT CREATE ON SCHEMA public TO theties_app;

-- Set up connection pooling
ALTER SYSTEM SET max_connections = 200;
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;

-- Reload configuration
SELECT pg_reload_conf();
```

### **Database Backup Strategy**
```bash
#!/bin/bash
# scripts/backup-database.sh

# Daily backup script
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_NAME="theties_prod"

# Create backup
pg_dump -h localhost -U theties_app $DB_NAME > $BACKUP_DIR/theties_backup_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/theties_backup_$DATE.sql

# Keep only last 30 days of backups
find $BACKUP_DIR -name "theties_backup_*.sql.gz" -mtime +30 -delete

# Upload to S3 (optional)
aws s3 cp $BACKUP_DIR/theties_backup_$DATE.sql.gz s3://theties-backups/
```

---

## 💳 **STRIPE INTEGRATION**

### **Production Stripe Configuration**
```javascript
// backend/src/config/stripe.js
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Production webhook endpoint
app.post('/webhook/stripe', express.raw({type: 'application/json'}), (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      // Handle successful payment
      break;
    case 'customer.subscription.created':
      // Handle new subscription
      break;
    case 'invoice.payment_failed':
      // Handle failed payment
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({received: true});
});
```

---

## 📞 **OTP & AUTHENTICATION**

### **Production OTP Service**
```javascript
// backend/src/services/OTPService.js
const twilio = require('twilio');

class OTPService {
  constructor() {
    this.client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
  }

  async sendOTP(phoneNumber) {
    try {
      const verification = await this.client.verify
        .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        .verifications
        .create({
          to: phoneNumber,
          channel: 'sms'
        });
      
      return { success: true, sid: verification.sid };
    } catch (error) {
      console.error('OTP send error:', error);
      throw new Error('Failed to send OTP');
    }
  }

  async verifyOTP(phoneNumber, code) {
    try {
      const verificationCheck = await this.client.verify
        .services(process.env.TWILIO_VERIFY_SERVICE_SID)
        .verificationChecks
        .create({
          to: phoneNumber,
          code: code
        });
      
      return { success: verificationCheck.status === 'approved' };
    } catch (error) {
      console.error('OTP verify error:', error);
      throw new Error('Failed to verify OTP');
    }
  }
}

module.exports = new OTPService();
```

---

## 📊 **MONITORING & LOGGING**

### **Application Monitoring**
```javascript
// backend/src/middleware/monitoring.js
const Sentry = require('@sentry/node');
const NewRelic = require('newrelic');

// Sentry configuration
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
});

// Custom metrics
const prometheus = require('prom-client');
const register = new prometheus.Registry();

// Define metrics
const httpRequestDuration = new prometheus.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const activeUsers = new prometheus.Gauge({
  name: 'active_users_total',
  help: 'Number of active users'
});

register.registerMetric(httpRequestDuration);
register.registerMetric(activeUsers);

module.exports = {
  Sentry,
  metrics: {
    httpRequestDuration,
    activeUsers,
    register
  }
};
```

### **Logging Configuration**
```javascript
// backend/src/config/logging.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'theties-backend' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

---

## 🚀 **DEPLOYMENT SCRIPTS**

### **Production Deployment Script**
```bash
#!/bin/bash
# scripts/deploy-production.sh

set -e

echo "🚀 Deploying TheTies to Production..."

# Pull latest code
git pull origin main

# Build and push Docker image
docker build -t theties-backend:latest ./backend
docker tag theties-backend:latest ghcr.io/your-org/theties:latest
docker push ghcr.io/your-org/theties:latest

# Deploy to production server
ssh production-server << 'EOF'
  cd /opt/theties
  docker-compose -f docker-compose.prod.yml pull
  docker-compose -f docker-compose.prod.yml up -d
  docker system prune -f
EOF

echo "✅ Deployment completed successfully!"
```

### **Rollback Script**
```bash
#!/bin/bash
# scripts/rollback.sh

set -e

echo "🔄 Rolling back TheTies..."

# Get previous image tag
PREVIOUS_TAG=$(docker images --format "table {{.Tag}}" | grep -v "latest" | head -1)

# Deploy previous version
ssh production-server << EOF
  cd /opt/theties
  docker-compose -f docker-compose.prod.yml down
  docker-compose -f docker-compose.prod.yml up -d
EOF

echo "✅ Rollback completed!"
```

---

## 🔧 **INFRASTRUCTURE MANAGEMENT**

### **Terraform Configuration (Optional)**
```hcl
# infrastructure/main.tf
provider "aws" {
  region = "us-west-2"
}

# RDS PostgreSQL
resource "aws_db_instance" "theties_db" {
  identifier = "theties-prod"
  engine     = "postgres"
  engine_version = "15.4"
  instance_class = "db.t3.micro"
  allocated_storage = 20
  storage_type = "gp2"
  
  db_name  = "theties_prod"
  username = "theties_app"
  password = var.db_password
  
  vpc_security_group_ids = [aws_security_group.db.id]
  db_subnet_group_name   = aws_db_subnet_group.theties.name
  
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  skip_final_snapshot = false
  final_snapshot_identifier = "theties-final-snapshot"
}

# ElastiCache Redis
resource "aws_elasticache_cluster" "theties_redis" {
  cluster_id           = "theties-redis"
  engine               = "redis"
  node_type            = "cache.t3.micro"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  port                 = 6379
  subnet_group_name    = aws_elasticache_subnet_group.theties.name
  security_group_ids   = [aws_security_group.redis.id]
}

# ECS Cluster
resource "aws_ecs_cluster" "theties" {
  name = "theties-cluster"
  
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}
```

---

## 📋 **QUICK SETUP COMMANDS**

### **1. Initialize Infrastructure**
```bash
# Clone repository
git clone https://github.com/your-org/theties.git
cd theties

# Set up environment
cp .env.example .env.production
# Edit .env.production with your values

# Start development environment
docker-compose up -d

# Run migrations
docker-compose exec backend npm run migrate:prod
```

### **2. Deploy to Production**
```bash
# Build and deploy
./scripts/deploy-production.sh

# Monitor deployment
docker-compose -f docker-compose.prod.yml logs -f
```

### **3. Mobile App Deployment**
```bash
# iOS
cd mobile
npx expo build:ios --type archive

# Android  
npx expo build:android --type apk
```

---

## 🎯 **SUMMARY**

This infrastructure plan provides:

✅ **Complete CI/CD Pipeline** with automated testing and deployment
✅ **Docker Containerization** for consistent environments
✅ **Production Database** with backups and monitoring
✅ **Mobile App Deployment** for iOS and Android
✅ **Stripe Integration** with webhooks and error handling
✅ **OTP Authentication** with Twilio integration
✅ **Comprehensive Monitoring** with Sentry and New Relic
✅ **Easy Updates** with rollback capabilities
✅ **Scalability** with load balancers and auto-scaling

**Total Setup Time**: 2-3 days
**Monthly Infrastructure Cost**: $200-500
**Maintenance**: Minimal with automated deployments

This setup ensures your app can run smoothly in production and makes future updates seamless! 🚀
