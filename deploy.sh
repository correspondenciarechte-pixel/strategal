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
    if !  docker compose version &> /dev/null; then
        print_error "Docker Compose is not installed or not in PATH."
        exit 1
    fi
}

# Function to check and free a port
free_port() {
    local port=$1
    if [ -z "$port" ]; then
        return
    fi
    
    print_warning "Checking port $port..."
    
    # Check if port is in use by Docker containers
    local container_id=$(docker ps --format "{{.ID}}\t{{.Ports}}" | grep ":$port" | awk '{print $1}' | head -1)
    if [ ! -z "$container_id" ]; then
        print_warning "Port $port is in use by container $container_id, stopping it..."
        docker stop "$container_id" 2>/dev/null
        docker rm -f "$container_id" 2>/dev/null
    fi
    
    # Check for containers in Created/Exited state using this port
    local all_containers=$(docker ps -a --format "{{.ID}}\t{{.Names}}" | grep -E "strategal|mysql_db" | awk '{print $1}')
    for cid in $all_containers; do
        if [ ! -z "$cid" ]; then
            docker rm -f "$cid" 2>/dev/null
        fi
    done
    
    # Check if port is in use by a system process
    if command -v lsof > /dev/null 2>&1; then
        local pid=$(sudo lsof -ti:$port 2>/dev/null)
        if [ ! -z "$pid" ]; then
            print_warning "Port $port is in use by process $pid, killing it..."
            sudo kill -9 "$pid" 2>/dev/null
        fi
    elif command -v ss > /dev/null 2>&1; then
        local pid=$(sudo ss -tlnp | grep ":$port " | grep -oP 'pid=\K[0-9]+' | head -1)
        if [ ! -z "$pid" ]; then
            print_warning "Port $port is in use by process $pid, killing it..."
            sudo kill -9 "$pid" 2>/dev/null
        fi
    fi
    
    print_status "Port $port should be free now"
}

# Function to clean up containers and prevent port conflicts
cleanup_containers() {
    local env_type=$1
    local compose_file="docker-compose.${env_type}.yml"
    
    print_warning "Cleaning up existing containers..."
    
    # Stop and remove containers using the compose files
    docker compose -f docker-compose.yml -f "$compose_file" down 2>/dev/null
    
    # Stop ALL compose configurations to be safe
    docker compose -f docker-compose.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.stg.yml down 2>/dev/null
    
    # Remove any stray containers with strategal names
    docker ps -aq --filter "name=strategal" | xargs -r docker stop 2>/dev/null
    docker ps -aq --filter "name=strategal" | xargs -r docker rm -f 2>/dev/null
    docker ps -aq --filter "name=mysql_db" | xargs -r docker stop 2>/dev/null
    docker ps -aq --filter "name=mysql_db" | xargs -r docker rm -f 2>/dev/null
    
    # Read port from .env file if it exists
    if [ -f ".env" ] || [ -f ".env.${env_type}" ]; then
        local env_file=".env"
        [ -f ".env.${env_type}" ] && env_file=".env.${env_type}"
        
        local frontend_port=$(grep "^FRONTEND_PORT=" "$env_file" 2>/dev/null | cut -d'=' -f2 | tr -d '"' | tr -d "'" | xargs)
        if [ ! -z "$frontend_port" ]; then
            free_port "$frontend_port"
        fi
    fi
    
    # Clean up stopped containers
    docker container prune -f > /dev/null 2>&1
    
    # Small delay to ensure ports are released
    sleep 2
    
    print_status "Cleanup completed"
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
    
    # Clean up existing containers first to avoid conflicts
    cleanup_containers "$env_type"
    
    # Remove existing .env and copy selected environment
    echo "Removing existing .env file..."
    rm -f .env
    echo "Copying $env_file to .env..."
    cp "$env_file" .env
    echo "Environment variables loaded from $env_file"
    
    # Read and free the frontend port before starting
    local frontend_port=$(grep "^FRONTEND_PORT=" .env 2>/dev/null | cut -d'=' -f2 | tr -d '"' | tr -d "'" | xargs)
    if [ -z "$frontend_port" ]; then
        # Use default port based on environment
        case $env_type in
            "prod") frontend_port="4205" ;;
            "stg") frontend_port="4000" ;;
            *) frontend_port="4201" ;;
        esac
    fi
    free_port "$frontend_port"
    
    # Start services (no need for --env-file since .env is now present)
    docker compose -f docker-compose.yml -f "$compose_file" up -d --build
    
    if [ $? -eq 0 ]; then
        print_status "${env_type} environment started successfully!"
        
        # Read URLs from environment
        local server_name=$(grep "^SERVER_NAME=" .env 2>/dev/null | cut -d'=' -f2 | tr -d '"' | tr -d "'" | xargs)
        local api_url=$(grep "^API_URL=" .env 2>/dev/null | cut -d'=' -f2 | tr -d '"' | tr -d "'" | xargs)
        
        # Show service URLs based on environment
        case $env_type in
            "dev")
                echo -e "${GREEN}Frontend:${NC} http://localhost:4201"
                echo -e "${GREEN}Backend:${NC}  http://localhost:3000/api"
                echo -e "${GREEN}Database:${NC} localhost:3306"
                echo -e "${GREEN}phpMyAdmin:${NC} http://localhost:8080"
                ;;
            "stg"|"prod")
                if [ ! -z "$server_name" ]; then
                    echo -e "${GREEN}Frontend:${NC} https://${server_name} (o http://localhost:${frontend_port})"
                else
                    echo -e "${GREEN}Frontend:${NC} http://localhost:${frontend_port}"
                fi
                if [ ! -z "$api_url" ]; then
                    echo -e "${GREEN}Backend API:${NC} ${api_url}"
                else
                    echo -e "${GREEN}Backend:${NC} http://localhost:3000/api"
                fi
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
    
    # Stop using all possible compose files
    docker compose -f docker-compose.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.stg.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.prod.yml down 2>/dev/null
    
    # Remove any remaining strategal containers
    docker ps -aq --filter "name=strategal" | xargs -r docker rm -f 2>/dev/null
    
    print_status "All services stopped and cleaned up"
}

# Function to clean all containers aggressively
clean_all() {
    print_header "Cleaning all containers and resources..."
    
    # Stop all compose configurations
    docker compose -f docker-compose.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.stg.yml down 2>/dev/null
    docker compose -f docker-compose.yml -f docker-compose.prod.yml down 2>/dev/null
    
    # Force remove all strategal containers (both running and stopped)
    docker ps -aq --filter "name=strategal" | xargs -r docker stop 2>/dev/null
    docker ps -aq --filter "name=strategal" | xargs -r docker rm -f 2>/dev/null
    docker ps -aq --filter "name=mysql_db" | xargs -r docker stop 2>/dev/null
    docker ps -aq --filter "name=mysql_db" | xargs -r docker rm -f 2>/dev/null
    
    # Free common ports
    free_port 4205  # prod frontend
    free_port 4201  # dev frontend
    free_port 4000  # stg frontend
    
    # Clean up stopped containers
    docker container prune -f
    
    # Clean up networks (optional, be careful with this)
    # docker network prune -f
    
    print_status "All strategal containers cleaned up"
}

# Function to show help
show_help() {
    print_header "Strategal Deployment Script"
    echo "Usage: ./deploy.sh [dev|stg|prod|stop|clean|help]"
    echo
    echo "Commands:"
    echo "  dev     - Start development environment"
    echo "  stg     - Start staging environment"
    echo "  prod    - Start production environment"
    echo "  stop    - Stop all services"
    echo "  clean   - Aggressively clean all containers"
    echo "  help    - Show this help message"
    echo
    echo "Examples:"
    echo "  ./deploy.sh dev      # Start development"
    echo "  ./deploy.sh prod     # Start production"
    echo "  ./deploy.sh stop     # Stop all services"
    echo "  ./deploy.sh clean    # Clean all containers (fix port conflicts)"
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
        "clean")
            clean_all
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Run main function with all arguments
main "$@"
