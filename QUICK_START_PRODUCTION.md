# 🚀 **Quick Start: Production Setup**

## ⚡ **5-Minute Production Setup**

### **1. Prerequisites**
```bash
# Install required tools
brew install docker docker-compose git
# or
apt-get install docker docker-compose git
```

### **2. Clone & Setup**
```bash
# Clone repository
git clone https://github.com/your-org/theties.git
cd theties

# Copy environment template
cp .env.example .env.production

# Edit production environment
nano .env.production
```

### **3. Environment Variables**
```bash
# .env.production
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@localhost:5432/theties_prod
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secure-jwt-secret
STRIPE_SECRET_KEY=sk_live_your_stripe_key
GOOGLE_MAPS_API_KEY=your_google_maps_key
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_VERIFY_SERVICE_SID=your_twilio_verify_service_sid
SENTRY_DSN=your_sentry_dsn
CORS_ORIGINS=https://yourdomain.com
```

### **4. Nginx Configuration**
```bash
# Update your domain in nginx.prod.conf
# Replace "yourdomain.com" with your actual domain
nano nginx.prod.conf
```

### **4. Start Production Environment**
```bash
# Start all services
docker-compose -f docker-compose.prod.yml up -d

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### **5. Deploy Updates**
```bash
# Deploy new version
./scripts/deploy-production.sh

# Check health
curl http://localhost/health
```

---

## 📱 **Mobile App Deployment**

### **iOS App Store**
```bash
cd mobile
npx expo build:ios --type archive
# Upload to App Store Connect
```

### **Android Play Store**
```bash
cd mobile
npx expo build:android --type apk
# Upload to Play Console
```

---

## 🔧 **CI/CD Setup**

### **GitHub Actions Secrets**
Add these secrets to your GitHub repository:
- `PROD_HOST`: Your production server IP
- `PROD_USER`: SSH username
- `PROD_SSH_KEY`: SSH private key
- `STRIPE_SECRET_KEY`: Stripe production key
- `GOOGLE_MAPS_API_KEY`: Google Maps API key

### **Automatic Deployment**
Push to `main` branch → Automatic deployment! 🚀

---

## 📊 **Monitoring**

### **Health Checks**
- **API Health**: `http://your-domain/health`
- **Database**: `docker-compose ps`
- **Logs**: `docker-compose logs -f`

### **Key Metrics**
- Response time: < 500ms
- Uptime: 99.9%
- Error rate: < 0.1%

---

## 🆘 **Troubleshooting**

### **Common Issues**
```bash
# Restart services
docker-compose restart

# View logs
docker-compose logs backend

# Check database
docker-compose exec postgres psql -U theties -d theties_prod

# Rollback deployment
./scripts/deploy-production.sh rollback
```

### **Emergency Contacts**
- **Technical Issues**: Check logs first
- **Database Issues**: Check connection strings
- **Payment Issues**: Verify Stripe keys

---

## 🎯 **Success Checklist**

- [ ] ✅ Environment variables configured
- [ ] ✅ Docker containers running
- [ ] ✅ Database migrations completed
- [ ] ✅ API health check passing
- [ ] ✅ Mobile apps built and uploaded
- [ ] ✅ CI/CD pipeline working
- [ ] ✅ Monitoring configured
- [ ] ✅ SSL certificates installed
- [ ] ✅ Domain configured
- [ ] ✅ Backup strategy implemented

**🎉 Your app is now production-ready!**

---

## 📞 **Support**

- **Documentation**: `INFRASTRUCTURE_PLAN.md`
- **Deployment**: `scripts/deploy-production.sh`
- **Monitoring**: Check Docker logs
- **Updates**: Push to main branch

**Total Setup Time**: 30 minutes
**Monthly Cost**: $200-500
**Maintenance**: Automated with CI/CD
