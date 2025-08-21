#!/bin/bash

# Strategal Deployment Script
# Usage: ./deploy.sh [dev|stg|prod]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if Docker is running
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
}

# Function to check if Docker Compose is available
check_docker_compose() {
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install it and try again."
        exit 1
    fi
}

# Function to stop all services
stop_services() {
    print_status "Stopping all services..."
    docker-compose down
    print_success "All services stopped"
}

# Function to clean up
cleanup() {
    print_status "Cleaning up..."
    docker-compose down -v
    docker system prune -f
    print_success "Cleanup completed"
}

# Function to deploy development environment
deploy_dev() {
    print_status "Deploying development environment..."
    
    # Copy environment variables
    if [ -f "env.dev" ]; then
        cp env.dev .env
        print_success "Environment variables loaded from env.dev"
    else
        print_warning "env.dev not found, using default values"
    fi
    
    # Start services
    docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
    
    print_success "Development environment deployed!"
    print_status "Services available at:"
    echo "  Frontend: http://localhost:4200"
    echo "  Backend:  http://localhost:3000"
    echo "  Database: localhost:3306"
}

# Function to deploy staging environment
deploy_stg() {
    print_status "Deploying staging environment..."
    
    # Copy environment variables
    if [ -f "env.stg" ]; then
        cp env.stg .env
        print_success "Environment variables loaded from env.stg"
    else
        print_warning "env.stg not found, using default values"
    fi
    
    # Start services
    docker-compose -f docker-compose.yml -f docker-compose.stg.yml up -d --build
    
    print_success "Staging environment deployed!"
    print_status "Services available at:"
    echo "  Frontend: http://localhost:4000"
    echo "  Backend:  http://localhost:3000"
    echo "  Database: localhost:3306"
}

# Function to deploy production environment
deploy_prod() {
    print_status "Deploying production environment..."
    
    # Copy environment variables
    if [ -f "env.prod" ]; then
        cp env.prod .env
        print_success "Environment variables loaded from env.prod"
    else
        print_warning "env.prod not found, using default values"
    fi
    
    # Start services
    docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
    
    print_success "Production environment deployed!"
    print_status "Services available at:"
    echo "  Frontend: http://localhost:4000"
    echo "  Backend:  http://localhost:3000"
    echo "  Database: localhost:3306"
}

# Function to show status
show_status() {
    print_status "Current service status:"
    docker-compose ps
}

# Function to show logs
show_logs() {
    print_status "Showing logs (Ctrl+C to exit):"
    docker-compose logs -f
}

# Function to show help
show_help() {
    echo "Strategal Deployment Script"
    echo "=========================="
    echo ""
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  dev     - Deploy development environment"
    echo "  stg     - Deploy staging environment"
    echo "  prod    - Deploy production environment"
    echo "  stop    - Stop all services"
    echo "  clean   - Stop and clean up all services and volumes"
    echo "  status  - Show current service status"
    echo "  logs    - Show logs for all services"
    echo "  help    - Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 dev      # Deploy development environment"
    echo "  $0 stg      # Deploy staging environment"
    echo "  $0 prod     # Deploy production environment"
    echo "  $0 stop     # Stop all services"
}

# Main script logic
main() {
    # Check prerequisites
    check_docker
    check_docker_compose
    
    # Parse command line arguments
    case "${1:-help}" in
        dev)
            deploy_dev
            ;;
        stg)
            deploy_stg
            ;;
        prod)
            deploy_prod
            ;;
        stop)
            stop_services
            ;;
        clean)
            cleanup
            ;;
        status)
            show_status
            ;;
        logs)
            show_logs
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            print_error "Unknown command: $1"
            echo ""
            show_help
            exit 1
            ;;
    esac
}

# Run main function with all arguments
main "$@"
