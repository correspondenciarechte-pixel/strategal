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
    
    # First, find ALL containers that might be using this port (including Created/Exited)
    local all_containers=$(docker ps -a --format "{{.ID}}\t{{.Names}}\t{{.Ports}}" | grep -E ":$port->|:$port/" | awk '{print $1}')
    
    if [ ! -z "$all_containers" ]; then
        for container_id in $all_containers; do
            if [ ! -z "$container_id" ]; then
                local container_name=$(docker ps -a --filter "id=$container_id" --format "{{.Names}}")
                print_warning "Found container $container_name ($container_id) using port $port, removing it..."
                docker stop "$container_id" 2>/dev/null || true
                docker rm -f "$container_id" 2>/dev/null || true
            fi
        done
    fi
    
    # Check for any frontend containers (Docker Compose may name them differently)
    # This is critical because containers in "Created" state can reserve ports
    local frontend_containers=$(docker ps -a --format "{{.ID}}\t{{.Names}}" | grep -i frontend | awk '{print $1}')
    if [ ! -z "$frontend_containers" ]; then
        print_warning "Found frontend container(s), force removing..."
        for cid in $frontend_containers; do
            if [ ! -z "$cid" ]; then
                docker stop "$cid" 2>/dev/null || true
                docker rm -f "$cid" 2>/dev/null || true
            fi
        done
        # Extra wait to ensure Docker releases the port
        sleep 2
    fi
    
    # Also check for containers by checking their port bindings using docker inspect
    # This catches containers in "Created" state that might not show ports in docker ps
    local all_containers_by_id=$(docker ps -aq)
    if [ ! -z "$all_containers_by_id" ]; then
        for cid in $all_containers_by_id; do
            # Check HostPort bindings for this specific port
            local host_port=$(docker inspect "$cid" 2>/dev/null | grep -o "\"HostPort\":\"$port\"" || true)
            if [ ! -z "$host_port" ]; then
                local container_name=$(docker ps -a --filter "id=$cid" --format "{{.Names}}")
                print_warning "Found container $container_name ($cid) binding to host port $port, removing it..."
                docker stop "$cid" 2>/dev/null || true
                docker rm -f "$cid" 2>/dev/null || true
            fi
        done
    fi
    
    # Also check for any other strategal containers regardless of port status
    local strategal_containers=$(docker ps -a --filter "name=strategal" --format "{{.ID}}")
    if [ ! -z "$strategal_containers" ]; then
        for cid in $strategal_containers; do
            if [ ! -z "$cid" ]; then
                docker stop "$cid" 2>/dev/null || true
                docker rm -f "$cid" 2>/dev/null || true
            fi
        done
    fi
    
    # Check if port is in use by a system process (not Docker)
    if command -v lsof > /dev/null 2>&1; then
        local pid=$(sudo lsof -ti:$port 2>/dev/null | head -1)
        if [ ! -z "$pid" ]; then
            # Check if it's a Docker process (don't kill Docker itself)
            local is_docker=$(ps -p $pid -o comm= 2>/dev/null | grep -i docker)
            if [ -z "$is_docker" ]; then
                print_warning "Port $port is in use by process $pid, killing it..."
                sudo kill -9 "$pid" 2>/dev/null || true
            fi
        fi
    elif command -v ss > /dev/null 2>&1; then
        local pid=$(sudo ss -tlnp 2>/dev/null | grep ":$port " | awk '{print $6}' | cut -d= -f2 | cut -d, -f1 | head -1)
        if [ ! -z "$pid" ] && [ "$pid" != "-" ]; then
            local is_docker=$(ps -p $pid -o comm= 2>/dev/null | grep -i docker)
            if [ -z "$is_docker" ]; then
                print_warning "Port $port is in use by process $pid, killing it..."
                sudo kill -9 "$pid" 2>/dev/null || true
            fi
        fi
    fi
    
    # Clean up Docker networks that might be holding the port
    docker network prune -f > /dev/null 2>&1
    
    # Small delay to ensure everything is released
    sleep 3
    
    # Verify port is free
    if command -v ss > /dev/null 2>&1; then
        local still_in_use=$(sudo ss -tlnp 2>/dev/null | grep ":$port ")
        if [ ! -z "$still_in_use" ]; then
            print_warning "Port $port might still be in use. Details:"
            echo "$still_in_use"
        else
            print_status "Port $port is now free"
        fi
    else
        print_status "Port $port cleanup completed"
    fi
}

# Function to clean up containers and prevent port conflicts
cleanup_containers() {
    local env_type=$1
    local compose_file="docker-compose.${env_type}.yml"
    
    print_warning "Cleaning up existing containers..."
    
    # Stop and remove containers using the compose files (including created containers)
    docker compose -f docker-compose.yml -f "$compose_file" down --remove-orphans 2>/dev/null || true
    
    # Stop ALL compose configurations to be safe (remove orphans and created containers)
    docker compose -f docker-compose.yml down --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.stg.yml down --remove-orphans 2>/dev/null || true
    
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
    
    # Do a down with the specific compose files to clean up any "Created" containers
    # This ensures all containers (including frontend) are properly removed before starting
    print_warning "Cleaning up compose project before start..."
    docker compose -f docker-compose.yml -f "$compose_file" down --remove-orphans 2>/dev/null || true
    sleep 2
    
    # Remove any frontend containers that might exist
    # Docker Compose generates names based on project name, so we search for any container with "frontend" in name
    local frontend_containers=$(docker ps -a --format "{{.ID}}\t{{.Names}}" | grep -i frontend | awk '{print $1}')
    if [ ! -z "$frontend_containers" ]; then
        print_warning "Removing existing frontend containers..."
        for cid in $frontend_containers; do
            docker rm -f "$cid" 2>/dev/null || true
        done
        sleep 1
    fi
    
    # Verify port is still free
    if command -v ss > /dev/null 2>&1; then
        local port_check=$(sudo ss -tlnp 2>/dev/null | grep ":$frontend_port ")
        if [ ! -z "$port_check" ]; then
            print_error "Port $frontend_port is still in use! Details:"
            echo "$port_check"
            print_error "Please check manually: sudo ss -tlnp | grep $frontend_port"
            
            # Try to clean iptables rules that might be blocking the port
            print_warning "Attempting to clean iptables rules for port $frontend_port..."
            sudo iptables -t nat -L -n | grep ":$frontend_port" | awk '{print $7}' | cut -d: -f1 | xargs -r -I {} sudo iptables -t nat -D DOCKER {} 2>/dev/null || true
            sleep 2
        fi
    fi
    
    # Clean up any Docker iptables rules that might be blocking the port
    # This is a known issue where Docker leaves stale iptables rules after container failures
    print_warning "Cleaning Docker iptables rules for port $frontend_port..."
    if command -v iptables > /dev/null 2>&1; then
        # Get line numbers in reverse order to delete from bottom to top
        local lines=$(sudo iptables -t nat -L DOCKER -n --line-numbers 2>/dev/null | grep ":$frontend_port " | awk '{print $1}' | sort -rn)
        if [ ! -z "$lines" ]; then
            for line in $lines; do
                sudo iptables -t nat -D DOCKER "$line" 2>/dev/null || true
            done
        fi
    fi
    
    sleep 2
    
    # CRITICAL: Find and remove any containers in "Created" state that have this port mapped
    # This happens when Docker creates the container but fails to start it due to port binding
    print_warning "Checking for containers in 'Created' state blocking port $frontend_port..."
    local created_containers=$(docker ps -a --filter "status=created" --format "{{.ID}}")
    if [ ! -z "$created_containers" ]; then
        for cid in $created_containers; do
            # Check if this container has the port mapped
            local port_inspect=$(docker inspect "$cid" 2>/dev/null | grep -o "\"HostPort\":\"$frontend_port\"" || true)
            if [ ! -z "$port_inspect" ]; then
                local container_name=$(docker ps -a --filter "id=$cid" --format "{{.Names}}")
                print_warning "Found container $container_name ($cid) in 'Created' state with port $frontend_port, removing it..."
                docker rm -f "$cid" 2>/dev/null || true
                sleep 1
            fi
        done
    fi
    
    # Double check: remove any frontend container that might exist
    local remaining_frontend=$(docker ps -a --format "{{.ID}}\t{{.Names}}" | grep -i frontend | awk '{print $1}')
    if [ ! -z "$remaining_frontend" ]; then
        for cid in $remaining_frontend; do
            docker rm -f "$cid" 2>/dev/null || true
        done
    fi
    sleep 1
    
    # Start services with --force-recreate to ensure clean start
    print_warning "Starting all services..."
    docker compose -f docker-compose.yml -f "$compose_file" up -d --build --force-recreate --remove-orphans
    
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
    
    # Stop using all possible compose files (remove orphans)
    docker compose -f docker-compose.yml down --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.stg.yml down --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.prod.yml down --remove-orphans 2>/dev/null || true
    
    # Remove any remaining strategal containers
    docker ps -aq --filter "name=strategal" | xargs -r docker rm -f 2>/dev/null
    
    print_status "All services stopped and cleaned up"
}

# Function to clean all containers aggressively
clean_all() {
    print_header "Cleaning all containers and resources..."
    
    print_warning "Stopping all compose configurations..."
    # Stop all compose configurations (remove orphans, volumes, and created containers)
    docker compose -f docker-compose.yml down -v --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.stg.yml down -v --remove-orphans 2>/dev/null || true
    docker compose -f docker-compose.yml -f docker-compose.prod.yml down -v --remove-orphans 2>/dev/null || true
    
    print_warning "Removing all strategal containers..."
    # Force remove all strategal containers (both running and stopped)
    local strategal_ids=$(docker ps -aq --filter "name=strategal")
    if [ ! -z "$strategal_ids" ]; then
        echo "$strategal_ids" | xargs -r docker stop 2>/dev/null || true
        echo "$strategal_ids" | xargs -r docker rm -f 2>/dev/null || true
    fi
    
    local mysql_ids=$(docker ps -aq --filter "name=mysql_db")
    if [ ! -z "$mysql_ids" ]; then
        echo "$mysql_ids" | xargs -r docker stop 2>/dev/null || true
        echo "$mysql_ids" | xargs -r docker rm -f 2>/dev/null || true
    fi
    
    print_warning "Freeing common ports..."
    # Free common ports
    free_port 4205  # prod frontend
    free_port 4201  # dev frontend
    free_port 4000  # stg frontend
    free_port 3000  # backend
    free_port 8080  # phpmyadmin
    
    print_warning "Cleaning up Docker resources..."
    # Clean up stopped containers
    docker container prune -f > /dev/null 2>&1 || true
    
    # Clean up networks
    docker network prune -f > /dev/null 2>&1 || true
    
    print_status "All strategal containers and resources cleaned up"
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

