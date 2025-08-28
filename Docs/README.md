
# Strategal - Comprehensive Legal Management System

A complete legal management system built with **Angular 19** (Frontend) and **NestJS** (Backend), designed to handle all aspects of legal practice.

## 🚀 Quick Start with Docker

### Prerequisites
- Docker Desktop installed and running
- Docker Compose available
- Minimum 8GB RAM available

### Environment Configuration
The project uses environment-specific files (`.env.dev`, `.env.stg`, `.env.prod`) that are automatically loaded by the deployment scripts using `--env-file`. No manual copying to `.env` is required.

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

## 🏗️ System Architecture

### Frontend (Angular 19)
- **Framework**: Angular 19 with Signals and modern Control Flow
- **Architecture**: Feature-based with lazy loading
- **State Management**: Angular Signals for reactive state
- **UI**: Bootstrap 5.3.3 + custom SCSS
- **Components**: Standalone components with OnPush strategy

### Backend (NestJS)
- **Framework**: NestJS with TypeScript
- **Database**: MySQL 8.0 with TypeORM
- **Authentication**: JWT with refresh tokens
- **Architecture**: Modular with decorators
- **Validation**: Class-validator and class-transformer

### Database
- **Engine**: MySQL 8.0.43
- **ORM**: TypeORM with automatic migrations
- **Synchronization**: Configurable per environment
- **Backup**: Docker persistent volumes

## 📊 System Modules

### 🔐 Authentication and Users
- **Auth Module**: Login, registration, email verification
- **Users Module**: User management and profiles
- **Roles Module**: Role and permission system
- **User Access Tokens**: Session management

### 📋 Case Management
- **Case File**: Main case files
- **Case File Stage**: Case stages and tracking
- **Client**: Client management
- **Document**: Document system

### ⚖️ Specialized Legal Areas
- **IMPI**: Trademarks and intellectual property
- **Judicial CT**: Judicial courts
- **State CT**: State courts
- **Notarial**: Notarial acts
- **Corporate**: Corporate control

### 📈 Tracking and Compliance
- **Amparo Compliance**: Amparo compliance
- **Authority Compliance**: Authority compliance
- **TJajal Compliance**: TJajal compliance
- **Six Month Follow-up**: Semi-annual tracking

### 💰 Financial Management
- **Treasury**: Treasury and payments
- **Corporate Payment**: Corporate payments
- **Promotion**: Promotions and discounts

### 🔔 Notifications and Alerts
- **Alert**: Alert system
- **Communication**: Communications
- **Mail**: Email service

## 🌍 Environment Configuration

### Development (`.env.dev`)
- **Database**: `strategal_dev`
- **Frontend**: Port 4201 (Angular dev server)
- **Backend**: Port 3000
- **Features**: Hot reload, debugging, detailed logging
- **Volumes**: Real-time synchronization

### Staging (`.env.stg`)
- **Database**: `strategal_stg`
- **Frontend**: Port 4000 (Nginx)
- **Backend**: Port 3000
- **Features**: Production build, health checks

### Production (`.env.prod`)
- **Database**: `strategal_prod`
- **Frontend**: Port 4000 (Nginx)
- **Backend**: Port 3000
- **Features**: Optimized build, resource limits, security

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

## 📱 Services and Ports

| Service | Port | Description |
|---------|------|-------------|
| Frontend | 4201 (dev), 4000 (stg/prod) | Angular application served by Nginx |
| Backend | 3000 | NestJS API server |
| Database | 3306 | MySQL 8.0 |
| phpMyAdmin | 8080 | Database administration |
| Backend Debug | 9229 | Debug port (dev only) |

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

### 4. Rebuild if Needed
```bash
# Windows
deploy.bat dev

# Linux/Mac
./deploy.sh dev
```

## 🚀 Production Deployment

### 1. Configure Environment Variables
```bash
# Edit .env.prod with production values
# No need to copy to .env - scripts use --env-file directly
```

### 2. Deploy Production
```bash
# Windows
deploy.bat prod

# Linux/Mac
./deploy.sh prod
```

### 3. Monitor Status
```bash
# Windows
deploy.bat status

# Linux/Mac
./deploy.sh status
```

## 📚 Documentation

- **[DOCKER.md](DOCKER.md)** - Comprehensive Docker documentation
- **[API Reference](angular/docs/api-reference.md)** - API documentation
- **[Architecture](angular/docs/architecture.md)** - System architecture
- **[Coding Standards](angular/docs/coding-standards.md)** - Development guidelines
- **[Development Guide](angular/docs/development.md)** - Development guide
- **[Component Guide](angular/docs/components.md)** - Component documentation

## 🔧 Troubleshooting

### Common Issues

1. **Port Already in Use**:
   ```bash
   # Stop conflicting services
   deploy.bat stop
   # or
   ./deploy.sh stop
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
   ./deploy.sh clean
   ./deploy.sh dev
   ```

### Getting Help

- Check logs: `deploy.bat logs` or `./deploy.sh logs`
- Verify environment variables
- Check port conflicts
- Review [DOCKER.md](DOCKER.md) for detailed information

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test with Docker: `deploy.bat dev` or `./deploy.sh dev`
5. Submit pull request

## 📄 License

This project is proprietary software. All rights reserved.

## 🆘 Support

For technical support:
1. Review the documentation
2. Check logs: `deploy.bat logs` or `./deploy.sh logs`
3. Verify Docker is running
4. Check environment configuration

---

**Developed by**: Jarabesoft Development Team  
**Version**: 2.0.0  
**Last Updated**: January 2025

