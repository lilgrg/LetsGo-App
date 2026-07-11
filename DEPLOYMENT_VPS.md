# Deploying TheTies Backend to VPS Server with Docker

This guide provides step-by-step instructions for deploying TheTies backend (Node.js/Express API) to a VPS server using Docker and Docker Compose.

**Note:** TheTies is a React Native mobile app that connects to this backend API. The mobile app will be distributed through app stores (iOS App Store and Google Play Store), while this guide focuses on deploying only the backend service.

## Prerequisites

1. **VPS Server Requirements:**
   - Ubuntu 20.04 LTS or later (or equivalent Linux distribution)
   - Minimum 4GB RAM, 2 CPU cores, 20GB disk space
   - Non-root user with sudo privileges
   - Domain name pointing to your server's IP address

2. **Software Requirements:**
   - Docker (latest version)
   - Docker Compose (v2.x)
   - Git

## Step 1: Prepare Your VPS Server

1. Update your system packages:
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

2. Install required packages:
   ```bash
   sudo apt install -y curl git wget
   ```

3. Install Docker:
   ```bash
   # Remove any old versions
   sudo apt remove docker docker-engine docker.io containerd runc

   # Install Docker repository
   sudo apt install ca-certificates curl gnupg lsb-release
   sudo mkdir -p /etc/apt/keyrings
   curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
   sudo apt update
   sudo apt install docker-ce docker-ce-cli containerd.io docker-compose-plugin
   ```

4. Add your user to the docker group:
   ```bash
   sudo usermod -aG docker $USER
   ```

5. Log out and back in to apply the changes.

6. Enable and start Docker:
   ```bash
   sudo systemctl enable docker
   sudo systemctl start docker
   ```

## Step 2: Transfer Backend Files to VPS

You need to transfer the backend files to your VPS. There are several ways to do this:

**Option 1: Direct Transfer**
1. On your development machine, create an archive of the backend directory:
   ```bash
   cd /path/to/your/theties/repo
   tar -czf theties-backend.tar.gz -C backend .
   ```

2. Transfer the archive to your VPS:
   ```bash
   scp theties-backend.tar.gz user@your_vps_ip:~/
   ```

3. On your VPS, extract the files:
   ```bash
   cd ~
   mkdir theties-backend && cd theties-backend
   tar -xzf ../theties-backend.tar.gz
   ```

**Option 2: Git Transfer**
1. If your code is in a Git repository, you can clone it directly on the VPS:
   ```bash
   cd ~
   git clone your_repository_url theties-backend
   cd theties-backend
   # If you only want the backend part:
   # You might need to extract just the backend directory from the cloned repository
   ```

**Option 3: Manual Upload**
1. Use an SFTP client or similar tool to upload the backend directory directly to your VPS.

## Step 3: Set Up Deployment Files

1. Once you have the backend files on your VPS, you need to add the necessary deployment files:

2. Create the production Docker Compose file in your backend directory:
   ```bash
   cd ~/theties-backend
   # You'll need to create or copy docker-compose.prod.yml with the content from the original repo
   ```

3. Create the production Nginx configuration:
   ```bash
   # You'll need to create or copy nginx.prod.conf with the content from the original repo
   ```

4. Create the deployment script:
   ```bash
   mkdir -p scripts
   # You'll need to create or copy the deploy-to-vps.sh script from the original repo
   chmod +x scripts/deploy-to-vps.sh
   ```

## Step 4: Configure Environment Variables

1. Create a production environment file:
   ```bash
   cd ~/theties-backend
   # Create .env.prod file with appropriate content from the original repo
   ```

2. Edit the .env.prod file with your actual values:
   ```bash
   nano .env.prod
   ```
   
   Update all the placeholder values with your actual production values:
   - Database credentials
   - JWT secret (use a strong, random string)
   - API keys (Stripe, AWS, Twilio, etc.)
   - Email configuration
   - Any other service-specific credentials

## Step 5: Configure SSL Certificates (Recommended)

1. Install Certbot:
   ```bash
   sudo apt install certbot
   ```

2. Obtain SSL certificates (replace yourdomain.com with your actual domain):
   ```bash
   sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com
   ```

3. Update the nginx.prod.conf file to point to your certificates:
   ```
   ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
   ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
   ```

## Step 6: Update Domain Configuration

1. Update the server_name values in nginx.prod.conf:
   ```bash
   cd ~/theties-backend
   nano nginx.prod.conf
   ```
   
   Replace `_` with your actual domain name in both server blocks.

## Step 7: Prepare the SSL Directory

1. Create the SSL directory structure:
   ```bash
   cd ~/theties-backend
   mkdir -p ssl
   ```

2. If you're using SSL certificates, create symbolic links:
   ```bash
   cd ~/theties-backend
   sudo ln -s /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./ssl/certificate.crt
   sudo ln -s /etc/letsencrypt/live/yourdomain.com/privkey.pem ./ssl/private.key
   ```

## Step 8: Deploy the Backend

1. Make sure you're in the correct directory and the deployment script is executable:
   ```bash
   cd ~/theties-backend
   chmod +x scripts/deploy-to-vps.sh
   ```

2. Run the deployment script:
   ```bash
   ./scripts/deploy-to-vps.sh
   ```

## Step 8: Configure Firewall (Optional but Recommended)

1. Enable UFW firewall:
   ```bash
   sudo ufw enable
   ```

2. Allow necessary ports:
   ```bash
   sudo ufw allow ssh
   sudo ufw allow 'Nginx Full'  # Opens ports 80, 443
   # Or specifically:
   # sudo ufw allow 80
   # sudo ufw allow 443
   ```

## Step 9: Verify the Backend Deployment

1. Check if all services are running:
   ```bash
   cd ~/theties-backend
   docker-compose -f docker-compose.prod.yml ps
   ```

2. Check the logs for any errors:
   ```bash
   cd ~/theties-backend
   docker-compose -f docker-compose.prod.yml logs
   ```

3. Test the backend API by making a request to the health endpoint:
   ```bash
   curl https://yourdomain.com/health
   ```
   
   You should get a JSON response indicating the service is running.

## Connecting Mobile App to Backend

1. Update your mobile app's environment variables to point to your deployed backend:
   ```bash
   # In mobile/.env
   API_BASE_URL=https://yourdomain.com/api
   ```
   
2. Build and deploy your mobile app to the app stores (iOS App Store and Google Play Store)

## Managing the Backend

### View Logs
```bash
cd ~/theties-backend
docker-compose -f docker-compose.prod.yml logs -f
```

### Update the Backend
1. Navigate to your backend directory and update files:
   ```bash
   cd ~/theties-backend
   # Update your backend files with new code (via git pull, scp, etc.)
   ```
2. Rebuild and restart:
   ```bash
   cd ~/theties-backend
   docker-compose -f docker-compose.prod.yml up -d --build
   ```

### Backup Database
```bash
cd ~/theties-backend
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U theties -d theties_prod > backup-$(date +%Y%m%d).sql
```

### Stop the Backend
```bash
cd ~/theties-backend
docker-compose -f docker-compose.prod.yml down
```

## Troubleshooting

### Common Issues:

1. **Permission Errors:** Ensure your user is in the docker group and you've logged out and back in.

2. **Port Already in Use:** Make sure ports 80 and 443 are available and not used by other services.

3. **Environment Variables Not Loaded:** Verify your .env.prod file has the correct values and proper permissions.

4. **SSL/HTTPS Issues:** Check that your SSL certificates are correctly configured and accessible.

5. **Database Connection Issues:** Ensure the DATABASE_URL in your .env.prod file is correct and the database service is running.

6. **Mobile App Connection Issues:** Verify your mobile app is configured to connect to the correct backend URL.

### Useful Commands:

- Check service status: `cd ~/theties-backend && docker-compose -f docker-compose.prod.yml ps`
- View logs: `cd ~/theties-backend && docker-compose -f docker-compose.prod.yml logs -f [service-name]`
- Execute commands in containers: `cd ~/theties-backend && docker-compose -f docker-compose.prod.yml exec [service-name] [command]`
- Check Docker system usage: `docker system df`

## Security Best Practices

1. Keep your system and Docker updated regularly.
2. Use strong, unique passwords for all services.
3. Regularly rotate API keys and other credentials.
4. Monitor logs for suspicious activity.
5. Use SSL/TLS for all communications.
6. Restrict access using firewall rules.
7. Regular database backups.

## Scaling Considerations

The production Docker Compose file is already configured to run 3 replicas of the backend service. You can adjust this by modifying the `replicas` value in `docker-compose.prod.yml` under the backend service.

Additionally, consider:
- Using a managed PostgreSQL service instead of running it in a container
- Implementing a load balancer in front of the Nginx service for high availability
- Using a CDN for static assets
- Setting up monitoring and alerting