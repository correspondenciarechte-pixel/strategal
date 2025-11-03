#!/bin/bash

# Strategal Deployment Script
# Usage: ./deploy.sh [dev|stg|prod|stop|help]

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

# Check if Docker is running
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
}

# Check if Docker Compose is available
check_docker_compose() {
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed or not in PATH."
        exit 1
    fi
}

# Function to start environment
start_environment() {
    local env_type=$1
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    print_header "Starting ${env_type} environment..."
    
    # Check if environment file exists
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_status "Environment variables loaded from $env_file"
    
    # Remove existing .env and copy selected environment
    echo "Removing existing .env file..."
    rm -f .env
    echo "Copying $env_file to .env..."
    cp "$env_file" .env
    echo "Environment variables loaded from $env_file"
    
    # Start services (no need for --env-file since .env is now present)
    docker compose -f docker-compose.yml -f "$compose_file" up -d --build
    
    if [ $? -eq 0 ]; then
        print_status "${env_type} environment started successfully!"
        
        # Show service URLs based on environment
        case $env_type in
            "dev")
                echo -e "${GREEN}Frontend:${NC} http://localhost:4201"
                echo -e "${GREEN}Backend:${NC}  http://localhost:3000/api"
                echo -e "${GREEN}Database:${NC} localhost:3306"
                echo -e "${GREEN}phpMyAdmin:${NC} http://localhost:8080"
                ;;
            "stg"|"prod")
                echo -e "${GREEN}Frontend:${NC} http://localhost:4000"
                echo -e "${GREEN}Backend:${NC}  http://localhost:3000/api"
                echo -e "${GREEN}Database:${NC} localhost:3306"
                echo -e "${GREEN}phpMyAdmin:${NC} http://localhost:8080"
                ;;
        esac
        
        echo
        echo -e "${YELLOW}Presiona Enter para ver los logs...${NC}"
        read
        
        echo
        echo -e "${YELLOW}Mostrando logs en tiempo real...${NC}"
        echo -e "${YELLOW}Presiona Ctrl+C para salir${NC}"
        docker compose -f docker-compose.yml -f "$compose_file" logs -f
    else
        print_error "Failed to start ${env_type} environment!"
        exit 1
    fi
}

# Function to stop all services
stop_services() {
    print_header "Stopping all services..."
    docker compose down
    print_status "All services stopped"
}

# Function to show help
show_help() {
    print_header "Strategal Deployment Script"
    echo "Usage: ./deploy.sh [dev|stg|prod|stop|help]"
    echo
    echo "Commands:"
    echo "  dev     - Start development environment"
    echo "  stg     - Start staging environment"
    echo "  prod    - Start production environment"
    echo "  stop    - Stop all services"
    echo "  help    - Show this help message"
    echo
    echo "Examples:"
    echo "  ./deploy.sh dev      # Start development"
    echo "  ./deploy.sh prod     # Start production"
    echo "  ./deploy.sh stop     # Stop all services"
}

# Main script logic
main() {
    # Check prerequisites
    check_docker
    check_docker_compose
    
    # Parse command line arguments
    case "${1:-help}" in
        "dev")
            start_environment "dev"
            ;;
        "stg")
            start_environment "stg"
            ;;
        "prod")
            start_environment "prod"
            ;;
        "stop")
            stop_services
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Run main function with all arguments
main "$@"
