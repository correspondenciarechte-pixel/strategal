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
    
    # Rebuild frontend with --no-cache to ensure entrypoint.sh changes are applied
    print_status "Rebuilding frontend container..."
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" build frontend --no-cache
    
    if [ $? -ne 0 ]; then
        print_error "Failed to build frontend container!"
        exit 1
    fi
    
    # Start services with --force-recreate to ensure clean start
    print_warning "Starting all services..."
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" up -d --force-recreate --remove-orphans
    
    if [ $? -eq 0 ]; then
        # Wait a moment for containers to start
        sleep 3
        
        # Restart frontend to ensure entrypoint.sh runs with new API_URL
        print_status "Restarting frontend to apply configuration changes..."
        docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" restart frontend
        
        # Also restart backend to ensure CORS_ORIGINS is updated
        print_status "Restarting backend to apply CORS configuration..."
        docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" restart backend
        
        sleep 2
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

# Function to show logs
show_logs() {
    local env_type=$1
    local service=${2:-""}
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    if [ -z "$service" ]; then
        print_header "Showing logs for all services (${env_type})..."
        docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" logs -f
    else
        print_header "Showing logs for ${service} (${env_type})..."
        docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" logs -f "$service"
    fi
}

# Function to show status
show_status() {
    local env_type=$1
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_header "Container Status (${env_type})"
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps
    echo
    print_status "Container Health:"
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"
}

# Function to restart a service
restart_service() {
    local env_type=$1
    local service=$2
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ -z "$service" ]; then
        print_error "Service name required! Usage: ./deploy.sh restart [dev|stg|prod] [service]"
        exit 1
    fi
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_header "Restarting ${service} (${env_type})..."
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" restart "$service"
    
    if [ $? -eq 0 ]; then
        print_status "${service} restarted successfully!"
        print_status "Showing logs (Ctrl+C to exit)..."
        sleep 2
        docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" logs -f "$service"
    else
        print_error "Failed to restart ${service}!"
        exit 1
    fi
}

# Function to rebuild a service
rebuild_service() {
    local env_type=$1
    local service=$2
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ -z "$service" ]; then
        print_error "Service name required! Usage: ./deploy.sh rebuild [dev|stg|prod] [service]"
        exit 1
    fi
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_header "Rebuilding ${service} (${env_type})..."
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" build --no-cache "$service"
    
    if [ $? -eq 0 ]; then
        print_status "${service} rebuilt successfully!"
        print_status "Restarting ${service}..."
        docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" up -d --force-recreate "$service"
        print_status "${service} restarted with new image!"
    else
        print_error "Failed to rebuild ${service}!"
        exit 1
    fi
}

# Function to execute a command in a container
exec_service() {
    local env_type=$1
    local service=$2
    local command=${3:-"sh"}
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ -z "$service" ]; then
        print_error "Service name required! Usage: ./deploy.sh exec [dev|stg|prod] [service] [command]"
        exit 1
    fi
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_status "Executing command in ${service} (${env_type}): $command"
    docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" exec "$service" $command
}

# Function to backup database
backup_database() {
    local env_type=$1
    local env_file=".env.${env_type}"
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    # Load environment variables
    source "$env_file"
    
    local backup_dir="./backups"
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_file="${backup_dir}/strategal_${env_type}_${timestamp}.sql"
    
    mkdir -p "$backup_dir"
    
    print_header "Backing up database (${env_type})..."
    
    local db_host=${DB_HOST:-mysql_db}
    local db_port=${DB_PORT:-3306}
    local db_user=${DB_USERNAME:-root}
    local db_pass=${DB_PASSWORD}
    local db_name=${DB_NAME:-strategal}
    
    if [ -z "$db_pass" ]; then
        print_error "DB_PASSWORD not found in $env_file!"
        exit 1
    fi
    
    # Try to get container name
    local mysql_container=$(docker ps --filter "name=mysql_db" --format "{{.Names}}" | head -1)
    
    if [ -z "$mysql_container" ]; then
        print_error "MySQL container not found! Is the database running?"
        exit 1
    fi
    
    print_status "Creating backup from container: $mysql_container"
    docker exec "$mysql_container" mysqldump -u"$db_user" -p"$db_pass" "$db_name" > "$backup_file"
    
    if [ $? -eq 0 ]; then
        local file_size=$(du -h "$backup_file" | cut -f1)
        print_status "Backup created successfully: $backup_file (${file_size})"
    else
        print_error "Backup failed!"
        rm -f "$backup_file"
        exit 1
    fi
}

# Function to show health check
show_health() {
    local env_type=$1
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_header "Health Check (${env_type})"
    
    # Check containers
    local containers=$(docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps --services)
    
    for service in $containers; do
        local status=$(docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps --format json "$service" 2>/dev/null | grep -o '"State":"[^"]*"' | cut -d'"' -f4)
        local health=$(docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps --format json "$service" 2>/dev/null | grep -o '"Health":"[^"]*"' | cut -d'"' -f4 || echo "N/A")
        
        if [ "$status" = "running" ]; then
            if [ "$health" = "healthy" ]; then
                echo -e "${GREEN}✓${NC} $service: ${GREEN}Healthy${NC}"
            elif [ "$health" = "N/A" ]; then
                echo -e "${GREEN}✓${NC} $service: ${GREEN}Running${NC} (no healthcheck)"
            else
                echo -e "${YELLOW}⚠${NC} $service: ${YELLOW}$health${NC}"
            fi
        else
            echo -e "${RED}✗${NC} $service: ${RED}$status${NC}"
        fi
    done
    
    echo
    print_status "Testing endpoints..."
    
    # Test frontend
    local frontend_port=$(grep "^FRONTEND_PORT=" "$env_file" 2>/dev/null | cut -d'=' -f2 | tr -d '"' | tr -d "'" | xargs)
    if [ ! -z "$frontend_port" ]; then
        if curl -s -o /dev/null -w "%{http_code}" "http://localhost:${frontend_port}" | grep -q "200\|301\|302"; then
            echo -e "${GREEN}✓${NC} Frontend (http://localhost:${frontend_port}): ${GREEN}Accessible${NC}"
        else
            echo -e "${RED}✗${NC} Frontend (http://localhost:${frontend_port}): ${RED}Not accessible${NC}"
        fi
    fi
    
    # Test backend
    local backend_port=$(grep "^BACKEND_PORT=" "$env_file" 2>/dev/null | cut -d'=' -f2 | tr -d '"' | tr -d "'" | xargs)
    backend_port=${backend_port:-3000}
    if curl -s -o /dev/null -w "%{http_code}" "http://localhost:${backend_port}/api/health" 2>/dev/null | grep -q "200"; then
        echo -e "${GREEN}✓${NC} Backend (http://localhost:${backend_port}/api/health): ${GREEN}Healthy${NC}"
    else
        echo -e "${YELLOW}⚠${NC} Backend (http://localhost:${backend_port}/api/health): ${YELLOW}Check failed${NC}"
    fi
}

# Function to show resource stats
show_stats() {
    local env_type=$1
    local env_file=".env.${env_type}"
    local compose_file="docker-compose.${env_type}.yml"
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        exit 1
    fi
    
    print_header "Resource Statistics (${env_type})"
    
    # Get container names
    local containers=$(docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps --services)
    local container_names=""
    
    for service in $containers; do
        local container_id=$(docker compose -f docker-compose.yml -f "$compose_file" --env-file "$env_file" ps -q "$service" 2>/dev/null)
        if [ ! -z "$container_id" ]; then
            container_names="$container_names $container_id"
        fi
    done
    
    if [ -z "$container_names" ]; then
        print_warning "No running containers found for ${env_type} environment"
        return
    fi
    
    docker stats --no-stream $container_names --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}"
}

# Function to show help
show_help() {
    print_header "Strategal Deployment Script"
    echo "Usage: ./deploy.sh [command] [options]"
    echo
    echo "Environment Commands:"
    echo "  dev                          - Start development environment"
    echo "  stg                          - Start staging environment"
    echo "  prod                         - Start production environment"
    echo "  stop                         - Stop all services"
    echo "  clean                        - Aggressively clean all containers"
    echo
    echo "Management Commands:"
    echo "  logs [env] [service]         - Show logs (service optional)"
    echo "  status [env]                 - Show container status"
    echo "  restart [env] [service]      - Restart a service"
    echo "  rebuild [env] [service]      - Rebuild a service (with --no-cache)"
    echo "  exec [env] [service] [cmd]   - Execute command in container"
    echo "  backup [env]                 - Backup database"
    echo "  health [env]                 - Check service health"
    echo "  stats [env]                  - Show resource statistics"
    echo "  help                         - Show this help message"
    echo
    echo "Examples:"
    echo "  ./deploy.sh prod                     # Start production"
    echo "  ./deploy.sh logs prod frontend       # Show frontend logs"
    echo "  ./deploy.sh restart prod backend     # Restart backend"
    echo "  ./deploy.sh rebuild prod frontend    # Rebuild frontend"
    echo "  ./deploy.sh exec prod backend sh     # Open shell in backend"
    echo "  ./deploy.sh backup prod              # Backup production DB"
    echo "  ./deploy.sh health prod              # Check service health"
    echo "  ./deploy.sh status prod              # Show container status"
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
        "logs")
            if [ -z "$2" ]; then
                print_error "Environment required! Usage: ./deploy.sh logs [dev|stg|prod] [service]"
                exit 1
            fi
            show_logs "$2" "$3"
            ;;
        "status")
            if [ -z "$2" ]; then
                print_error "Environment required! Usage: ./deploy.sh status [dev|stg|prod]"
                exit 1
            fi
            show_status "$2"
            ;;
        "restart")
            if [ -z "$2" ] || [ -z "$3" ]; then
                print_error "Environment and service required! Usage: ./deploy.sh restart [dev|stg|prod] [service]"
                exit 1
            fi
            restart_service "$2" "$3"
            ;;
        "rebuild")
            if [ -z "$2" ] || [ -z "$3" ]; then
                print_error "Environment and service required! Usage: ./deploy.sh rebuild [dev|stg|prod] [service]"
                exit 1
            fi
            rebuild_service "$2" "$3"
            ;;
        "exec")
            if [ -z "$2" ] || [ -z "$3" ]; then
                print_error "Environment and service required! Usage: ./deploy.sh exec [dev|stg|prod] [service] [command]"
                exit 1
            fi
            exec_service "$2" "$3" "$4"
            ;;
        "backup")
            if [ -z "$2" ]; then
                print_error "Environment required! Usage: ./deploy.sh backup [dev|stg|prod]"
                exit 1
            fi
            backup_database "$2"
            ;;
        "health")
            if [ -z "$2" ]; then
                print_error "Environment required! Usage: ./deploy.sh health [dev|stg|prod]"
                exit 1
            fi
            show_health "$2"
            ;;
        "stats")
            if [ -z "$2" ]; then
                print_error "Environment required! Usage: ./deploy.sh stats [dev|stg|prod]"
                exit 1
            fi
            show_stats "$2"
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Run main function with all arguments
main "$@"

