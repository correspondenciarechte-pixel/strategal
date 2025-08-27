# Makefile for Strategal Docker Operations
# Usage: make <target>

.PHONY: help dev stg prod build clean logs

# Default target
help:
	@echo "Strategal Docker Management"
	@echo "=========================="
	@echo ""
	@echo "Available targets:"
	@echo "  dev     - Start development environment"
	@echo "  stg     - Start staging environment"
	@echo "  prod    - Start production environment"
	@echo "  build   - Build all images"
	@echo "  clean   - Clean up containers and volumes"
	@echo "  logs    - Show logs for all services"
	@echo "  stop    - Stop all services"
	@echo "  restart - Restart all services"
	@echo ""

# Development environment
dev:
	@echo "Starting development environment..."
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
	@echo "Development environment started!"
	@echo "Frontend: http://localhost:4200"
	@echo "Backend:  http://localhost:3000"
	@echo "Database: localhost:3306"

# Staging environment
stg:
	@echo "Starting staging environment..."
	docker-compose -f docker-compose.yml -f docker-compose.stg.yml up -d
	@echo "Staging environment started!"
	@echo "Frontend: http://localhost:4000"
	@echo "Backend:  http://localhost:3000"
	@echo "Database: localhost:3306"

# Production environment
prod:
	@echo "Starting production environment..."
	docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
	@echo "Production environment started!"
	@echo "Frontend: http://localhost:4000"
	@echo "Backend:  http://localhost:3000"
	@echo "Database: localhost:3306"

# Build all images
build:
	@echo "Building all Docker images..."
	docker-compose build --no-cache
	@echo "All images built successfully!"

# Clean up
clean:
	@echo "Cleaning up containers and volumes..."
	docker-compose down -v
	docker system prune -f
	@echo "Cleanup completed!"

# Show logs
logs:
	@echo "Showing logs for all services..."
	docker-compose logs -f

# Stop all services
stop:
	@echo "Stopping all services..."
	docker-compose down
	@echo "All services stopped!"

# Restart all services
restart:
	@echo "Restarting all services..."
	docker-compose restart
	@echo "All services restarted!"

# Development with rebuild
dev-rebuild:
	@echo "Rebuilding and starting development environment..."
	docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
	@echo "Development environment rebuilt and started!"

# Staging with rebuild
stg-rebuild:
	@echo "Rebuilding and starting staging environment..."
	docker-compose -f docker-compose.yml -f docker-compose.stg.yml up -d --build
	@echo "Staging environment rebuilt and started!"

# Production with rebuild
prod-rebuild:
	@echo "Rebuilding and starting production environment..."
	docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
	@echo "Production environment rebuilt and started!"
