# Docker Setup for Strategal Project

## Overview

This project uses Docker for containerization with separate configurations for different environments:
- **Development** (`dev`) - For local development with hot reload
- **Staging** (`stg`) - For testing and pre-production
- **Production** (`prod`) - For production deployment

## Project Structure

```
├── docker-compose.yml          # Base configuration
├── docker-compose.dev.yml      # Development overrides
├── docker-compose.stg.yml      # Staging overrides
├── docker-compose.prod.yml     # Production overrides
├── env.dev                     # Development environment variables
├── env.stg                     # Staging environment variables
├── env.prod                    # Production environment variables
├── Makefile                    # Docker operations helper
├── nest/
│   ├── dockerfile             # Backend Dockerfile
│   └── .dockerignore          # Backend ignore file
└── angular/
    ├── dockerfile             # Frontend Dockerfile
    └── .dockerignore          # Frontend ignore file
```

## Quick Start

### Using Makefile (Recommended)

```bash
# Start development environment
make dev

# Start staging environment
make stg

# Start production environment
make prod

# Show all available commands
make help
```

### Using Docker Compose Directly

```bash
# Development
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Staging
docker-compose -f docker-compose.yml -f docker-compose.stg.yml up -d

# Production
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Environment Variables

### Development (`env.dev`)
- Database: `strategal_dev`
- Logging: Enabled
- Hot reload: Enabled
- Debug ports: Exposed

### Staging (`env.stg`)
- Database: `strategal_stg`
- Logging: Disabled
- Production build
- Health checks enabled

### Production (`env.prod`)
- Database: `strategal_prod`
- Logging: Minimal
- Production build
- Resource limits
- Health checks enabled

## Services

### MySQL Database
- **Port**: 3306
- **Version**: 8.0.43
- **Health Check**: Enabled
- **Data Persistence**: Volume-based

### Backend (NestJS)
- **Port**: 3000
- **Multi-stage build**: Development, Build, Production
- **Health Check**: Available at `/health`
- **User**: Non-root (nestjs:1001)

### Frontend (Angular)
- **Port**: 4000 (prod/stg), 4200 (dev)
- **Multi-stage build**: Development, Build, Production
- **Web Server**: Nginx
- **User**: Non-root (nginx-user:1001)

## Dockerfile Features

### Backend (NestJS)
- Multi-stage builds for optimization
- Non-root user for security
- Health checks
- Signal handling with dumb-init
- Separate development and production targets

### Frontend (Angular)
- Multi-stage builds for optimization
- Nginx for serving static files
- Non-root user for security
- Health checks
- Optimized for production

## Ports

| Service | Development | Staging/Production |
|---------|-------------|-------------------|
| Frontend | 4200 | 4000 |
| Backend | 3000 | 3000 |
| Database | 3306 | 3306 |
| Backend Debug | 9229 | - |

## Volumes

- **mysql-data-dev**: Development database data
- **mysql-data-stg**: Staging database data
- **mysql-data-prod**: Production database data
- **logs**: Application logs

## Health Checks

All services include health checks:
- **MySQL**: Database connectivity
- **Backend**: HTTP endpoint `/health`
- **Frontend**: HTTP endpoint `/`

## Security Features

- Non-root users in containers
- Resource limits in production
- Environment-specific configurations
- Secure signal handling

## Development Workflow

1. **Start Development Environment**:
   ```bash
   make dev
   ```

2. **Make Changes**: Edit code in your IDE
   - Backend: Hot reload enabled
   - Frontend: Hot reload enabled

3. **View Logs**:
   ```bash
   make logs
   ```

4. **Rebuild if Needed**:
   ```bash
   make dev-rebuild
   ```

## Production Deployment

1. **Set Environment Variables**:
   ```bash
   cp env.prod .env
   # Edit .env with production values
   ```

2. **Start Production Environment**:
   ```bash
   make prod
   ```

3. **Monitor Health**:
   ```bash
   docker-compose ps
   ```

## Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Check what's using the port
   netstat -tulpn | grep :3000
   
   # Stop conflicting services
   make stop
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
   make clean
   make build
   ```

### Logs and Debugging

```bash
# View all logs
make logs

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mysql_db

# Access container shell
docker-compose exec backend sh
docker-compose exec frontend sh
```

## Performance Optimization

### Development
- Volume mounts for hot reload
- No build caching
- Debug ports exposed

### Production
- Multi-stage builds
- Resource limits
- Health checks
- Optimized images

## Best Practices

1. **Always use the Makefile** for consistency
2. **Never commit `.env` files** to version control
3. **Use environment-specific configurations**
4. **Monitor resource usage** in production
5. **Regular health check monitoring**
6. **Backup database volumes** regularly

## Maintenance

### Regular Tasks
- Update base images
- Review security patches
- Monitor resource usage
- Clean up unused images/volumes

### Commands
```bash
# Clean up unused resources
make clean

# Update images
docker-compose pull

# Rebuild services
make prod-rebuild
```

## Support

For Docker-related issues:
1. Check the logs: `make logs`
2. Verify environment variables
3. Check port conflicts
4. Review Docker documentation
