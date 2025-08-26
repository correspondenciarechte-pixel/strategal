# Docker Setup for Strategal Project

## 📋 Overview

This project uses Docker for containerization with separate configurations for different environments:
- **Development** (`.env.dev`) - For local development with optimized hot reload
- **Staging** (`.env.stg`) - For testing and pre-production
- **Production** (`.env.prod`) - For production deployment

## 🏗️ Project Structure

```
├── docker-compose.yml          # Base configuration
├── docker-compose.dev.yml      # Development overrides
├── docker-compose.stg.yml      # Staging overrides
├── docker-compose.prod.yml     # Production overrides
├── .env.dev                    # Development environment variables
├── .env.stg                    # Staging environment variables
├── .env.prod                   # Production environment variables
├── restart-dev.bat             # Quick restart script (Windows)
├── restart-dev.sh              # Quick restart script (Linux/Mac)
├── deploy.bat                  # Deployment script (Windows)
├── deploy.sh                   # Deployment script (Linux/Mac)
├── nest/
│   ├── dockerfile             # Backend Dockerfile
│   └── .dockerignore          # Backend ignore file
└── angular/
    ├── dockerfile             # Frontend Dockerfile
    └── .dockerignore          # Frontend ignore file
```

## 🚀 Quick Start

### Using Deployment Scripts (Recommended)

#### Windows
```bash
# Start development environment
deploy.bat dev

# Start staging environment
deploy.bat stg

# Start production environment
deploy.bat prod

# Stop all services
deploy.bat stop

# Show help
deploy.bat help
```

#### Linux/Mac
```bash
# Start development environment
./deploy.sh dev

# Start staging environment
./deploy.sh stg

# Start production environment
./deploy.sh prod

# Stop all services
./deploy.sh stop

# Show help
./deploy.sh help
```

### Using Docker Compose Directly

```bash
# Development
docker-compose -f docker-compose.yml -f docker-compose.dev.yml --env-file .env.dev up -d

# Staging
docker-compose -f docker-compose.yml -f docker-compose.stg.yml --env-file .env.stg up -d

# Production
docker-compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod up -d
```

## 🔄 Hot Reload and Quick Restart

### Quick Restart Scripts

For development, special scripts have been created that optimize hot reload:

#### Windows (`restart-dev.bat`)
```bash
# Complete restart with rebuild
restart-dev.bat
```

#### Linux/Mac (`restart-dev.sh`)
```bash
# Complete restart with rebuild
./restart-dev.sh
```

### Hot Reload Features

#### Backend (NestJS)
- **Optimized script**: `nest start --watch` instead of `ts-node`
- **Nodemon**: Installed globally for better monitoring
- **File polling**: Configured with `CHOKIDAR_USEPOLLING=true`
- **Polling interval**: 1000ms for fast synchronization

#### Frontend (Angular)
- **Optimized command**: `npm start -- --poll=2000 --watch`
- **File polling**: Configured with `CHOKIDAR_USEPOLLING=true`
- **Polling interval**: 2000ms for efficient synchronization

## 🌍 Environment Variables

### Development (`.env.dev`)
- **Database**: `strategal`
- **Logging**: Enabled
- **Hot reload**: Enabled with optimized polling
- **Debug ports**: Exposed
- **Synchronization**: Real-time volumes

### Staging (`.env.stg`)
- **Database**: `strategal`
- **Logging**: Disabled
- **Build**: Production build
- **Health checks**: Enabled

### Production (`.env.prod`)
- **Database**: `strategal`
- **Logging**: Minimal
- **Build**: Optimized production build
- **Resource limits**: Configured
- **Health checks**: Enabled

## 🐳 Services

### MySQL Database
- **Port**: 3306
- **Version**: 8.0.43
- **Health Check**: Enabled
- **Data Persistence**: Volume-based
- **Initialization**: Automatic scripts from `./mysql-init`

### Backend (NestJS)
- **Port**: 3000
- **Multi-stage build**: Development, Build, Production
- **Health Check**: Available at `/health`
- **User**: Non-root (nestjs:1001)
- **Hot Reload**: Optimized with `nest start --watch`
- **Debug**: Port 9229 exposed in development

### Frontend (Angular)
- **Port**: 4201 (dev), 4000 (stg/prod)
- **Multi-stage build**: Development, Build, Production
- **Web Server**: Nginx in production
- **User**: Non-root (nginx-user:1001)
- **Hot Reload**: Optimized with polling

### phpMyAdmin
- **Port**: 8080
- **Host**: mysql_db
- **User**: root
- **Password**: Configured by environment variables

## 🔧 Dockerfile Features

### Backend (NestJS)
- **Multi-stage builds** for optimization
- **Non-root user** for security
- **Automatic health checks**
- **Signal handling** with dumb-init
- **Separate targets** for development and production
- **Nodemon** installed for better hot reload

### Frontend (Angular)
- **Multi-stage builds** for optimization
- **Nginx** for serving static files
- **Non-root user** for security
- **Automatic health checks**
- **Optimized** for production
- **Polling** configured for hot reload

## 📱 Ports

| Service | Development | Staging/Production |
|---------|-------------|-------------------|
| Frontend | 4201 | 4000 |
| Backend | 3000 | 3000 |
| Database | 3306 | 3306 |
| phpMyAdmin | 8080 | 8080 |
| Backend Debug | 9229 | - |

## 💾 Volumes

- **mysql-data-dev**: Development database data
- **mysql-data-stg**: Staging database data
- **mysql-data-prod**: Production database data
- **logs**: Application logs
- **node_modules**: Node.js modules (excluded from host)

## 🏥 Health Checks

All services include health checks:
- **MySQL**: Database connectivity
- **Backend**: HTTP endpoint `/health`
- **Frontend**: HTTP endpoint `/`

## 🔒 Security Features

- **Non-root users** in containers
- **Resource limits** in production
- **Environment-specific configurations**
- **Secure signal handling**
- **Isolated volumes** per environment

## 🛠️ Development Workflow

### 1. Start Development Environment
```bash
# Windows
deploy.bat dev

# Linux/Mac
./deploy.sh dev
```

### 2. Make Changes
- **Backend**: Hot reload enabled with `nest start --watch`
- **Frontend**: Hot reload enabled with optimized polling
- **Database**: Changes reflect automatically

### 3. View Logs
```bash
# Windows
deploy.bat logs

# Linux/Mac
./deploy.sh logs
```

### 4. Quick Restart (if needed)
```bash
# Windows
restart-dev.bat

# Linux/Mac
./restart-dev.sh
```

## 🚀 Production Deployment

### 1. Configure Environment Variables
```bash
# Edit .env.prod with production values
# No need to copy to .env - scripts use --env-file directly
```

### 2. Start Production Environment
```bash
# Windows
deploy.bat prod

# Linux/Mac
./deploy.sh prod
```

### 3. Monitor Status
```bash
# View container status
docker-compose ps

# View logs in real-time
docker-compose logs -f
```

## 🔧 Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Check what's using the port
   netstat -tulpn | grep :3000
   
   # Stop conflicting services
   deploy.bat stop
   # or
   ./deploy.sh stop
   ```

2. **Database Connection Issues**:
   ```bash
   # Check database health
   docker-compose exec mysql_db mysqladmin ping -uroot -p
   
   # View database logs
   docker-compose logs mysql_db
   ```

3. **Build Failures**:
   ```bash
   # Clean and rebuild
   restart-dev.bat
   # or
   ./restart-dev.sh
   ```

4. **Hot Reload Not Working**:
   ```bash
   # Verify volume configuration
   docker-compose -f docker-compose.yml -f docker-compose.dev.yml config
   
   # Restart with complete rebuild
   restart-dev.bat
   # or
   ./restart-dev.sh
   ```

### Logs and Debugging

```bash
# View all logs
deploy.bat logs
# or
./deploy.sh logs

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mysql_db

# Access container shell
docker-compose exec backend sh
docker-compose exec frontend sh
```

## ⚡ Performance Optimization

### Development
- **Volume mounts** for hot reload
- **No build caching** for immediate changes
- **Debug ports** exposed
- **Optimized polling** for file synchronization

### Production
- **Multi-stage builds** for optimization
- **Resource limits** configured
- **Health checks** enabled
- **Optimized images** for runtime

## 📋 Best Practices

1. **Always use deployment scripts** for consistency
2. **Never commit `.env` files** to version control
3. **Use environment-specific configurations**
4. **Monitor resource usage** in production
5. **Regular health checks** for monitoring
6. **Backup database volumes** regularly
7. **Use quick restart scripts** for development

## 🧹 Maintenance

### Regular Tasks
- Update base images
- Review security patches
- Monitor resource usage
- Clean up unused images/volumes

### Commands
```bash
# Clean up unused resources
docker system prune -a

# Update images
docker-compose pull

# Rebuild services
restart-dev.bat
# or
./restart-dev.sh
```

## 🔍 Monitoring and Debugging

### View Logs in Real-Time
```bash
# All services
deploy.bat logs

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Check Service Status
```bash
# Container status
docker-compose ps

# Resource statistics
docker stats
```

### Access Containers
```bash
# Backend shell
docker-compose exec backend sh

# Frontend shell
docker-compose exec frontend sh

# MySQL
docker-compose exec mysql_db mysql -uroot -p
```

## 🆘 Support

For Docker-related issues:
1. **View logs**: `deploy.bat logs` or `./deploy.sh logs`
2. **Verify environment variables**
3. **Check port conflicts**
4. **Review Docker documentation**
5. **Use quick restart scripts** for hot reload issues

---

**Last Updated**: January 2025  
**Version**: 2.0.0  
**Maintained by**: Jarabesoft Development Team
