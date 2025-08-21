
# Strategal Project

A comprehensive legal management system built with Angular (Frontend) and NestJS (Backend).

## 🚀 Quick Start with Docker

### Prerequisites
- Docker Desktop installed and running
- Docker Compose available

### Quick Commands (Windows)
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

### Quick Commands (Linux/Mac)
```bash
# Start development environment
make dev

# Start staging environment
make stg

# Start production environment
make prod

# Stop all services
make stop

# Show help
make help
```

## 🏗️ Project Structure

```
strategal/
├── angular/                    # Frontend (Angular)
│   ├── src/                   # Source code
│   ├── dockerfile            # Frontend Dockerfile
│   └── .dockerignore         # Frontend ignore file
├── nest/                      # Backend (NestJS)
│   ├── src/                  # Source code
│   ├── dockerfile            # Backend Dockerfile
│   └── .dockerignore         # Backend ignore file
├── docker-compose.yml         # Base Docker configuration
├── docker-compose.dev.yml     # Development overrides
├── docker-compose.stg.yml     # Staging overrides
├── docker-compose.prod.yml    # Production overrides
├── env.dev                    # Development environment variables
├── env.stg                    # Staging environment variables
├── env.prod                   # Production environment variables
├── Makefile                   # Docker operations helper (Linux/Mac)
├── deploy.bat                 # Deployment script (Windows)
├── deploy.sh                  # Deployment script (Linux/Mac)
└── DOCKER.md                  # Comprehensive Docker documentation
```

## 🌍 Environment Configuration

### Development (`env.dev`)
- **Database**: `strategal_dev`
- **Frontend Port**: 4200 (Angular dev server)
- **Backend Port**: 3000
- **Features**: Hot reload, debugging, verbose logging

### Staging (`env.stg`)
- **Database**: `strategal_stg`
- **Frontend Port**: 4000 (Nginx)
- **Backend Port**: 3000
- **Features**: Production build, health checks

### Production (`env.prod`)
- **Database**: `strategal_prod`
- **Frontend Port**: 4000 (Nginx)
- **Backend Port**: 3000
- **Features**: Production build, resource limits, security

## 🐳 Docker Features

### Multi-Stage Builds
- **Development**: Hot reload and debugging
- **Build**: Optimized compilation
- **Production**: Minimal runtime images

### Security
- Non-root users in containers
- Resource limits in production
- Health checks for all services
- Secure signal handling

### Performance
- Volume mounts for development
- Optimized production images
- Separate data volumes per environment

## 📱 Services

| Service | Port | Description |
|---------|------|-------------|
| Frontend | 4200 (dev), 4000 (stg/prod) | Angular application served by Nginx |
| Backend | 3000 | NestJS API server |
| Database | 3306 | MySQL 8.0 database |

## 🛠️ Development Workflow

1. **Start Development Environment**:
   ```bash
   # Windows
   deploy.bat dev
   
   # Linux/Mac
   make dev
   ```

2. **Make Changes**: Edit code in your IDE
   - Backend: Hot reload enabled
   - Frontend: Hot reload enabled

3. **View Logs**:
   ```bash
   # Windows
   deploy.bat logs
   
   # Linux/Mac
   make logs
   ```

4. **Rebuild if Needed**:
   ```bash
   # Windows
   deploy.bat dev
   
   # Linux/Mac
   make dev-rebuild
   ```

## 🚀 Production Deployment

1. **Set Environment Variables**:
   ```bash
   # Copy production environment
   copy env.prod .env
   # Edit .env with production values
   ```

2. **Deploy Production**:
   ```bash
   # Windows
   deploy.bat prod
   
   # Linux/Mac
   make prod
   ```

3. **Monitor Health**:
   ```bash
   # Windows
   deploy.bat status
   
   # Linux/Mac
   make status
   ```

## 📚 Documentation

- **[DOCKER.md](DOCKER.md)** - Comprehensive Docker documentation
- **[API Reference](angular/docs/api-reference.md)** - Backend API documentation
- **[Architecture](angular/docs/architecture.md)** - System architecture overview
- **[Coding Standards](angular/docs/coding-standards.md)** - Development guidelines

## 🔧 Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Stop conflicting services
   deploy.bat stop
   # or
   make stop
   ```

2. **Database Connection Issues**:
   ```bash
   # Check database health
   docker-compose exec mysql_db mysqladmin ping -uroot -p
   ```

3. **Build Failures**:
   ```bash
   # Clean and rebuild
   deploy.bat clean
   deploy.bat dev
   # or
   make clean
   make dev
   ```

### Getting Help

- Check logs: `deploy.bat logs` or `make logs`
- Verify environment variables
- Check port conflicts
- Review [DOCKER.md](DOCKER.md) for detailed information

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test with Docker: `deploy.bat dev` or `make dev`
5. Submit a pull request

## 📄 License

This project is proprietary software. All rights reserved.

## 🆘 Support

For technical support:
1. Check the documentation
2. Review logs: `deploy.bat logs` or `make logs`
3. Verify Docker is running
4. Check environment configuration

