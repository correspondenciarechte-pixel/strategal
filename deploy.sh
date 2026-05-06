#!/bin/bash

# Strategal Deployment Script
# Equivalent to deploy.bat for Unix/Linux/macOS systems

set -e  # Exit on any error

echo "Strategal Deployment Script"
echo "=========================="
echo

# Resolve desired environment from (1) arg, (2) DEPLOY_ENV, (3) default dev
ARG="${1:-${DEPLOY_ENV:-dev}}"

echo "Selected environment: $ARG"

# Function to ensure MySQL container exists and is healthy
ensure_mysql_healthy() {
    local PROJECT_NAME="$1"
    local COMPOSE_FILES="$2"
    local ENV_FILE="$3"
    local MAX_ATTEMPTS=60
    local ATTEMPT=0
    
    # Verificar si el contenedor existe (incluso si está detenido)
    CONTAINER_EXISTS=$(docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -c "mysql_db" || echo "0")
    CONTAINER_STATE=$(docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -o '"State":"[^"]*"' | cut -d'"' -f4 || echo "")
    
    if [ "$CONTAINER_EXISTS" = "0" ] || [ -z "$CONTAINER_STATE" ]; then
        echo "El contenedor MySQL no existe. Creándolo..."
        if ! docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" up -d mysql_db; then
            echo "Error: No se pudo crear el contenedor MySQL"
            return 1
        fi
        echo "Contenedor MySQL creado. Esperando a que inicie..."
        sleep 5
    elif [ "$CONTAINER_STATE" != "running" ]; then
        echo "El contenedor MySQL existe pero no está corriendo. Iniciándolo..."
        if ! docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" start mysql_db; then
            echo "Error: No se pudo iniciar el contenedor MySQL"
            return 1
        fi
        echo "Contenedor MySQL iniciado. Esperando a que esté saludable..."
        sleep 5
    else
        echo "El contenedor MySQL ya existe y está corriendo."
    fi
    
    # Esperar a que MySQL esté saludable
    echo "Esperando a que MySQL esté saludable..."
    while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
        # Verificar el estado del healthcheck usando docker compose ps
        # Buscar "healthy" en la salida del comando
        if docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -q "healthy"; then
            echo "MySQL está saludable y listo!"
            # Configurar permisos de MySQL y crear la base de datos
            ensure_mysql_permissions "$PROJECT_NAME" "$COMPOSE_FILES" "$ENV_FILE"
            ensure_database_exists "$PROJECT_NAME" "$COMPOSE_FILES" "$ENV_FILE"
            return 0
        fi
        
        # Verificar si el contenedor está en estado unhealthy
        if docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -q "unhealthy"; then
            if [ $((ATTEMPT % 10)) -eq 0 ]; then
                echo "ADVERTENCIA: MySQL está en estado 'unhealthy'. Verificando logs..."
                docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" logs --tail=5 mysql_db 2>/dev/null || true
            fi
        fi
        
        # También verificar si el contenedor está corriendo
        CURRENT_STATE=$(docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -o '"State":"[^"]*"' | cut -d'"' -f4 || echo "")
        if [ -z "$CURRENT_STATE" ] || [ "$CURRENT_STATE" != "running" ]; then
            echo "Advertencia: El contenedor MySQL no está corriendo. Estado: $CURRENT_STATE"
        fi
        
        ATTEMPT=$((ATTEMPT + 1))
        if [ $((ATTEMPT % 5)) -eq 0 ]; then
            echo "Esperando... (intento $ATTEMPT/$MAX_ATTEMPTS)"
        fi
        sleep 2
    done
    
    echo "ERROR: MySQL no alcanzó el estado 'healthy' después de $MAX_ATTEMPTS intentos"
    echo ""
    echo "Verificando estado del contenedor MySQL..."
    docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db 2>/dev/null || true
    echo ""
    echo "Últimos logs de MySQL:"
    docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" logs --tail=20 mysql_db 2>/dev/null || true
    echo ""
    echo "Posibles causas:"
    echo "- Credenciales incorrectas en $ENV_FILE"
    echo "- El contenedor MySQL está en estado inconsistente"
    echo "- Problemas de permisos en el volumen de datos"
    echo ""
    echo "Solución sugerida:"
    echo "1. Verifica las credenciales en $ENV_FILE"
    echo "2. Intenta detener y eliminar el contenedor MySQL:"
    echo "   docker compose -p \"$PROJECT_NAME\" $COMPOSE_FILES --env-file \"$ENV_FILE\" stop mysql_db"
    echo "   docker compose -p \"$PROJECT_NAME\" $COMPOSE_FILES --env-file \"$ENV_FILE\" rm -f mysql_db"
    echo "3. Vuelve a ejecutar el script de deploy"
    return 1
}

# Function to wait for MySQL to be healthy (mantener para compatibilidad)
wait_for_mysql_healthy() {
    ensure_mysql_healthy "$@"
}

# Function to ensure MySQL user permissions
ensure_mysql_permissions() {
    local PROJECT_NAME="$1"
    local COMPOSE_FILES="$2"
    local ENV_FILE="$3"
    
    # Cargar variables de entorno
    set -a
    source "$ENV_FILE"
    set +a
    
    local DB_USER="${DB_USERNAME:-root}"
    local DB_PASSWORD="${DB_PASSWORD:-${MYSQL_ROOT_PASSWORD}}"
    
    # Obtener el nombre del contenedor MySQL
    local MYSQL_CONTAINER=$(docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -o '"Name":"[^"]*"' | head -1 | cut -d'"' -f4 || echo "")
    
    if [ -z "$MYSQL_CONTAINER" ]; then
        echo "ADVERTENCIA: No se pudo encontrar el contenedor MySQL. Saltando configuración de permisos."
        return 1
    fi
    
    echo "Configurando permisos de MySQL para permitir conexiones desde cualquier host..."
    
    # Crear usuario root@% si no existe y darle todos los privilegios
    if docker exec "$MYSQL_CONTAINER" mysql -u"$DB_USER" -p"$DB_PASSWORD" -e "CREATE USER IF NOT EXISTS 'root'@'%' IDENTIFIED BY '$DB_PASSWORD'; GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' WITH GRANT OPTION; FLUSH PRIVILEGES;" 2>/dev/null; then
        echo "Permisos de MySQL configurados correctamente."
    else
        echo "ADVERTENCIA: No se pudieron configurar los permisos de MySQL. Intentando solo GRANT..."
        docker exec "$MYSQL_CONTAINER" mysql -u"$DB_USER" -p"$DB_PASSWORD" -e "GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' WITH GRANT OPTION; FLUSH PRIVILEGES;" 2>/dev/null || true
    fi
    
    return 0
}

# Function to ensure database exists
ensure_database_exists() {
    local PROJECT_NAME="$1"
    local COMPOSE_FILES="$2"
    local ENV_FILE="$3"
    
    # Cargar variables de entorno del archivo
    set -a
    source "$ENV_FILE"
    set +a
    
    local DB_NAME="${DB_NAME:-${MYSQL_DATABASE:-strategal}}"
    local DB_USER="${DB_USERNAME:-root}"
    local DB_PASSWORD="${DB_PASSWORD:-${MYSQL_ROOT_PASSWORD}}"
    
    # Obtener el nombre del contenedor MySQL
    local MYSQL_CONTAINER=$(docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -o '"Name":"[^"]*"' | head -1 | cut -d'"' -f4 || echo "")
    
    if [ -z "$MYSQL_CONTAINER" ]; then
        echo "ADVERTENCIA: No se pudo encontrar el contenedor MySQL. Saltando creación de BD."
        return 1
    fi
    
    echo "Verificando si la base de datos '$DB_NAME' existe..."
    
    # Verificar si la BD existe
    DB_EXISTS=$(docker exec "$MYSQL_CONTAINER" mysql -u"$DB_USER" -p"$DB_PASSWORD" -e "SHOW DATABASES LIKE '$DB_NAME';" 2>/dev/null | grep -c "$DB_NAME" || echo "0")
    
    if [ "$DB_EXISTS" = "0" ]; then
        echo "La base de datos '$DB_NAME' no existe. Creándola..."
        if docker exec "$MYSQL_CONTAINER" mysql -u"$DB_USER" -p"$DB_PASSWORD" -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>/dev/null; then
            echo "Base de datos '$DB_NAME' creada exitosamente."
        else
            echo "ERROR: No se pudo crear la base de datos '$DB_NAME'"
            return 1
        fi
    else
        echo "La base de datos '$DB_NAME' ya existe."
    fi
    
    return 0
}

# Function to ensure DB Manager (phpMyAdmin/Adminer) is healthy
ensure_manager_healthy() {
    local PROJECT_NAME="$1"
    local COMPOSE_FILES="$2"
    local ENV_FILE="$3"
    local SERVICE_NAME="$4" # phpmyadmin or adminer
    
    echo "Verificando servicio $SERVICE_NAME..."
    
    # Verificar si el contenedor ya existe y está healthy
    if docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps "$SERVICE_NAME" --format json 2>/dev/null | grep -q "healthy"; then
        echo "Servicio $SERVICE_NAME ya está saludable."
        return 0
    fi

    echo "Esperando a que $SERVICE_NAME esté saludable..."
    local MAX_ATTEMPTS=30
    local ATTEMPT=0
    
    while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
        if docker compose -p "$PROJECT_NAME" $COMPOSE_FILES --env-file "$ENV_FILE" ps "$SERVICE_NAME" --format json 2>/dev/null | grep -q "healthy"; then
            echo "$SERVICE_NAME está saludable y listo!"
            return 0
        fi
        
        ATTEMPT=$((ATTEMPT + 1))
        if [ $((ATTEMPT % 5)) -eq 0 ]; then
            echo "Esperando $SERVICE_NAME... ($ATTEMPT/$MAX_ATTEMPTS)"
        fi
        sleep 2
    done
    
    echo "ADVERTENCIA: $SERVICE_NAME no alcanzó el estado 'healthy', pero continuaremos."
    return 0
}

# Function to connect backend to MySQL network
connect_backend_to_mysql_network() {
    local PROJECT_NAME="${1:-strategal-db}"
    
    echo "Connecting backend to MySQL network..."
    
    # Detectar automáticamente el nombre de la red del proyecto MySQL
    MYSQL_NETWORK=$(docker network ls --filter "name=${PROJECT_NAME}" --format "{{.Name}}" | grep -E "${PROJECT_NAME}.*strategal-network" | head -1)
    
    if [ -z "$MYSQL_NETWORK" ]; then
        # Fallback al nombre esperado
        MYSQL_NETWORK="${PROJECT_NAME}_alma-network"
    fi
    
    if docker network connect "$MYSQL_NETWORK" strategal_backend 2>/dev/null; then
        echo "Backend conectado a la red MySQL: $MYSQL_NETWORK"
    else
        # Verificar si ya está conectado
        if docker inspect strategal_backend --format '{{ json .NetworkSettings.Networks }}' | grep -q "$MYSQL_NETWORK"; then
            echo "Backend ya está conectado a la red MySQL: $MYSQL_NETWORK"
        else
            echo "ADVERTENCIA: No se pudo conectar el backend a la red MySQL. Verifica que el contenedor 'strategal_backend' exista."
        fi
    fi
}

# Function to show help
show_help() {
    echo "Usage: ./deploy.sh [dev|stg|prod|restart|restart:env|stop|help]"
    echo
    echo "Commands:"
    echo "  dev         - Start development environment"
    echo "  stg         - Start staging environment"
    echo "  prod        - Start production environment"
    echo "  restart     - Restart services with environment refresh (auto-detect)"
    echo "  restart:dev - Restart services using development environment"
    echo "  restart:stg - Restart services using staging environment"
    echo "  restart:prod- Restart services using production environment"
    echo "  stop        - Stop all services"
    echo "  stopapp     - Stop only app (frontend/backend)"
    echo "  stopdb      - Stop only DB stack (mysql/phpmyadmin)"
    echo "  clean       - Remove all containers (mysql_db, phpmyadmin, backend, frontend)"
    echo "  help        - Show this help message"
    echo
    echo "Note: Ports are configured via environment variables in .env files:"
    echo "  FRONTEND_PORT, BACKEND_PORT, DB_PORT, PHPMYADMIN_PORT"
    echo
    echo "Restart Commands:"
    echo "  restart     - Auto-detects environment file (.env.dev, .env.stg, .env.prod, or .env)"
    echo "  restart:env - Forces specific environment (dev, stg, prod)"
    echo
    echo "The restart commands will:"
    echo "  1. Remove existing .env and copy the specified environment file"
    echo "  2. Stop existing services"
    echo "  3. Rebuild and start services with updated environment"
}

# Function to run development environment
run_dev() {
    echo "Starting development environment..."
    if [ ! -f ".env.dev" ]; then
        echo "Error: .env.dev file not found!"
        echo "Please create .env.dev file with required environment variables."
        exit 1
    fi
    
    # Load environment variables
    set -a
    source .env.dev
    set +a
    
    # Copiar .env.dev a .env para el build de Docker
    cp .env.dev .env
    
    # Asegurar que DB_HOST esté configurado correctamente
    export DB_HOST="${DB_HOST:-mysql_db}"
    
    # Levantar DB en stack separado y esperar a que MySQL esté saludable
    echo "Asegurando stack DB separado: project 'strategal-db' (mysql_db, phpmyadmin)..."
    ensure_mysql_healthy "strategal-db" "-f docker-compose.yml -f docker-compose.dev.yml" ".env.dev"
    docker compose -p strategal-db -f docker-compose.yml -f docker-compose.dev.yml --env-file .env.dev up -d phpmyadmin
    ensure_manager_healthy "strategal-db" "-f docker-compose.yml -f docker-compose.dev.yml" ".env.dev" "phpmyadmin"

    # Levantar aplicación con rebuild
    docker compose -f docker-compose.yml -f docker-compose.dev.yml --env-file .env.dev up -d --build backend frontend
    
    # Conectar backend a la red de MySQL para comunicación entre redes
    connect_backend_to_mysql_network "strategal-db"
    
    # Reiniciar backend para que tome la nueva configuración de red
    echo "Restarting backend to apply network configuration..."
    docker restart strategal_backend 2>/dev/null || echo "Backend restart skipped"
    
    echo
    echo "Development environment started!"
    echo "Frontend: http://localhost:${FRONTEND_PORT:-4205}"
    echo "Backend:  http://localhost:${BACKEND_PORT:-3000}/api"
    echo "Database: localhost:${DB_PORT:-3306}"
    echo "phpMyAdmin: http://localhost:${PHPMYADMIN_PORT:-8080}"
    echo
    echo "Press any key to view logs..."
    read -n 1 -s
    echo
    echo "Showing real-time logs..."
    echo "Press Ctrl+C to exit"
    docker-compose -f docker-compose.yml -f docker-compose.dev.yml logs -f
}

# Function to run staging environment
run_stg() {
    echo "Starting staging environment..."
    if [ ! -f ".env.stg" ]; then
        echo "Error: .env.stg file not found!"
        echo "Please create .env.stg file with required environment variables."
        exit 1
    fi
    
    # Load environment variables
    set -a
    source .env.stg
    set +a
    
    # Copiar .env.stg a .env para el build de Docker
    cp .env.stg .env
    
    # Asegurar que DB_HOST esté configurado correctamente
    export DB_HOST="${DB_HOST:-mysql_db}"
    
    # Levantar DB en stack separado y esperar a que MySQL esté saludable
    echo "Asegurando stack DB separado: project 'strategal-db-stg' (mysql_db, phpmyadmin)..."
    ensure_mysql_healthy "strategal-db-stg" "-f docker-compose.yml -f docker-compose.stg.yml" ".env.stg"
    docker compose -p strategal-db-stg -f docker-compose.yml -f docker-compose.stg.yml --env-file .env.stg up -d phpmyadmin
    ensure_manager_healthy "strategal-db-stg" "-f docker-compose.yml -f docker-compose.stg.yml" ".env.stg" "phpmyadmin"
    
    # Levantar aplicación con rebuild
    docker compose -f docker-compose.yml -f docker-compose.stg.yml --env-file .env.stg up -d --build backend frontend
    
    # Conectar backend a la red de MySQL para comunicación entre redes
    connect_backend_to_mysql_network "strategal-db-stg"
    
    # Reiniciar backend para que tome la nueva configuración de red
    echo "Restarting backend to apply network configuration..."
    docker restart strategal_backend 2>/dev/null || echo "Backend restart skipped"
    
    echo
    echo "Staging environment started!"
    echo "Frontend: http://localhost:${FRONTEND_PORT:-4205}"
    echo "Backend:  http://localhost:${BACKEND_PORT:-3000}/api"
    echo "Database: localhost:${DB_PORT:-3306}"
    echo "phpMyAdmin: http://localhost:${PHPMYADMIN_PORT:-8080}"
    echo
    echo "Press any key to view logs..."
    read -n 1 -s
    echo
    echo "Showing real-time logs..."
    echo "Press Ctrl+C to exit"
    docker-compose -f docker-compose.yml -f docker-compose.stg.yml logs -f
}

# Function to run production environment
run_prod() {
    echo "Starting production environment..."
    if [ ! -f ".env.prod" ]; then
        echo "Error: .env.prod file not found!"
        echo "Please create .env.prod file with required environment variables."
        exit 1
    fi
    
    # Load environment variables
    set -a
    source .env.prod
    set +a
    
    # Copiar .env.prod a .env para el build de Docker
    cp .env.prod .env
    
    # Asegurar que DB_HOST esté configurado correctamente
    export DB_HOST="${DB_HOST:-mysql_db}"
    export COMPOSE_PROFILES=production
    
    # Levantar DB en stack separado y esperar a que MySQL esté saludable
    echo "Asegurando stack DB separado: project 'strategal-db-prod' (mysql_db, adminer)..."
    # En producción, levantar MySQL y Adminer juntos porque Adminer depende de MySQL
    echo "Levantando MySQL y Adminer..."
    docker compose -p strategal-db-prod -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod up -d mysql_db adminer
    
    # Esperar a que MySQL esté saludable
    echo "Esperando a que MySQL esté saludable..."
    MAX_ATTEMPTS=60
    ATTEMPT=0
    while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
        if docker compose -p strategal-db-prod -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod ps mysql_db --format json 2>/dev/null | grep -q "healthy"; then
            echo "MySQL está saludable y listo!"
            break
        fi
        
        # Verificar si el contenedor está en estado unhealthy
        if docker compose -p strategal-db-prod -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod ps mysql_db --format json 2>/dev/null | grep -q "unhealthy"; then
            if [ $((ATTEMPT % 10)) -eq 0 ]; then
                echo "ADVERTENCIA: MySQL está en estado 'unhealthy'. Verificando logs..."
                docker compose -p strategal-db-prod -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod logs --tail=5 mysql_db 2>/dev/null || true
            fi
        fi
        
        ATTEMPT=$((ATTEMPT + 1))
        if [ $((ATTEMPT % 5)) -eq 0 ]; then
            echo "Esperando... (intento $ATTEMPT/$MAX_ATTEMPTS)"
        fi
        sleep 2
    done
    
    if [ $ATTEMPT -ge $MAX_ATTEMPTS ]; then
        echo "ERROR: MySQL no alcanzó el estado 'healthy' después de $MAX_ATTEMPTS intentos"
        docker compose -p strategal-db-prod -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod logs --tail=20 mysql_db 2>/dev/null || true
        exit 1
    fi
    
    # Levantar aplicación con rebuild
    docker compose -f docker-compose.yml -f docker-compose.prod.yml --env-file .env.prod up -d --build backend frontend
    
    # Conectar backend a la red de MySQL para comunicación entre redes
    connect_backend_to_mysql_network "strategal-db-prod"
    
    # Reiniciar backend para que tome la nueva configuración de red
    echo "Restarting backend to apply network configuration..."
    docker restart strategal_backend 2>/dev/null || echo "Backend restart skipped"
    
    echo
    echo "Production environment started!"
    echo "Frontend: http://localhost:${FRONTEND_PORT:-4205}"
    echo "Backend:  http://localhost:${BACKEND_PORT:-3000}/api"
    echo "Database: localhost:${DB_PORT:-3306} (solo red Docker interna)"
    echo "Adminer: http://localhost:${ADMINER_PORT:-8080} (solo localhost)"
    echo ""
    echo "IMPORTANTE: Adminer requiere credenciales de la base de datos para acceder."
    echo "Usuario: ${DB_USERNAME:-root}"
    echo "Base de datos: ${DB_NAME:-strategal}"
    echo
    echo "Press any key to view logs..."
    read -n 1 -s
    echo
    echo "Showing real-time logs..."
    echo "Press Ctrl+C to exit"
    docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f
}

# Function to restart services with environment refresh
run_restart() {
    echo "Restarting services with environment refresh..."
    
    # Detectar archivo de environment a usar
    if [ -f ".env.dev" ]; then
        ENV_FILE=".env.dev"
        ENV_NAME="development"
    elif [ -f ".env.stg" ]; then
        ENV_FILE=".env.stg"
        ENV_NAME="staging"
    elif [ -f ".env.prod" ]; then
        ENV_FILE=".env.prod"
        ENV_NAME="production"
    elif [ -f ".env" ]; then
        ENV_FILE=".env"
        ENV_NAME="current"
    else
        echo "Error: No environment file found (.env, .env.dev, .env.stg, .env.prod)!"
        exit 1
    fi
    
    echo "Using environment file: $ENV_FILE ($ENV_NAME)"
    
    # Eliminar .env existente y copiar el archivo de environment
    if [ -f ".env" ]; then
    echo "Removing existing .env file..."
        rm ".env"
    fi
    
    if [ "$ENV_FILE" != ".env" ]; then
        echo "Copying $ENV_FILE to .env..."
        cp "$ENV_FILE" ".env"
        echo "Environment variables loaded from $ENV_FILE"
    else
        echo "Using existing .env file..."
    fi
    
    # Load environment variables
    set -a
    if [ "$ENV_FILE" != ".env" ]; then
        source "$ENV_FILE"
    else
        source .env
    fi
    set +a
    
    # Determinar archivos de compose a usar basado en el environment ANTES de parar servicios
    if [ "$ENV_FILE" = ".env.dev" ]; then
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.dev.yml"
        ENV_FILE_ARG=".env.dev"
    elif [ "$ENV_FILE" = ".env.stg" ]; then
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.stg.yml"
        ENV_FILE_ARG=".env.stg"
    elif [ "$ENV_FILE" = ".env.prod" ]; then
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.prod.yml"
        ENV_FILE_ARG=".env.prod"
        export COMPOSE_PROFILES=production
    else
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.dev.yml"
        ENV_FILE_ARG=".env"
    fi
    
    # Parar SOLO servicios de la aplicación (frontend/backend), NO MySQL
    echo "Stopping application services (frontend/backend) only..."
    docker compose $COMPOSE_FILES --env-file "$ENV_FILE_ARG" stop frontend backend 2>/dev/null || true
    docker compose $COMPOSE_FILES --env-file "$ENV_FILE_ARG" rm -f frontend backend 2>/dev/null || true
    
    # Asegurar que DB_HOST esté configurado correctamente
    export DB_HOST="${DB_HOST:-mysql_db}"
    
    # Levantar DB primero si es necesario
    if [ "$ENV_FILE" = ".env.dev" ]; then
        echo "Asegurando stack DB separado..."
        ensure_mysql_healthy "strategal-db" "-f docker-compose.yml -f docker-compose.dev.yml" "$ENV_FILE_ARG"
        docker compose -p strategal-db -f docker-compose.yml -f docker-compose.dev.yml --env-file "$ENV_FILE_ARG" up -d phpmyadmin
        ensure_manager_healthy "strategal-db" "-f docker-compose.yml -f docker-compose.dev.yml" "$ENV_FILE_ARG" "phpmyadmin"
    elif [ "$ENV_FILE" = ".env.stg" ]; then
        echo "Asegurando stack DB separado..."
        ensure_mysql_healthy "strategal-db-stg" "-f docker-compose.yml -f docker-compose.stg.yml" "$ENV_FILE_ARG"
        docker compose -p strategal-db-stg -f docker-compose.yml -f docker-compose.stg.yml --env-file "$ENV_FILE_ARG" up -d phpmyadmin
        ensure_manager_healthy "strategal-db-stg" "-f docker-compose.yml -f docker-compose.stg.yml" "$ENV_FILE_ARG" "phpmyadmin"
    elif [ "$ENV_FILE" = ".env.prod" ]; then
        echo "Asegurando stack DB separado..."
        # En producción, levantar MySQL y Adminer juntos
        docker compose -p strategal-db-prod -f docker-compose.yml -f docker-compose.prod.yml --env-file "$ENV_FILE_ARG" up -d mysql_db adminer
        ensure_manager_healthy "strategal-db-prod" "-f docker-compose.yml -f docker-compose.prod.yml" "$ENV_FILE_ARG" "adminer"
        # Esperar a que MySQL esté saludable
        echo "Esperando a que MySQL esté saludable..."
        sleep 5
        MAX_ATTEMPTS=60
        ATTEMPT=0
        while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
            if docker compose -p strategal-db -f docker-compose.yml -f docker-compose.prod.yml --env-file "$ENV_FILE_ARG" ps mysql_db --format json 2>/dev/null | grep -q "healthy"; then
                echo "MySQL está saludable y listo!"
                break
            fi
            ATTEMPT=$((ATTEMPT + 1))
            if [ $((ATTEMPT % 5)) -eq 0 ]; then
                echo "Esperando... (intento $ATTEMPT/$MAX_ATTEMPTS)"
            fi
            sleep 2
        done
    fi
    
    # Levantar servicios con rebuild usando --env-file
    echo "Starting services with rebuild..."
    docker compose $COMPOSE_FILES --env-file "$ENV_FILE_ARG" up -d --build backend frontend
    
    # Conectar backend a la red de MySQL para comunicación entre redes
    if [ "$ENV_FILE" = ".env.prod" ]; then
        connect_backend_to_mysql_network "strategal-db-prod"
    elif [ "$ENV_FILE" = ".env.stg" ]; then
        connect_backend_to_mysql_network "strategal-db-stg"
    else
        connect_backend_to_mysql_network "strategal-db"
    fi
    
    # Reiniciar backend para que tome la nueva configuración de red
    echo "Restarting backend to apply network configuration..."
    docker restart strategal_backend 2>/dev/null || echo "Backend restart skipped"
    
    echo
    echo "Services restarted successfully!"
    echo "Environment: $ENV_NAME"
    echo "Frontend: http://localhost:${FRONTEND_PORT:-4205}"
    echo "Backend:  http://localhost:${BACKEND_PORT:-3000}/api"
    echo "Database: localhost:${DB_PORT:-3306}"
    if [ "$ENV_FILE" = ".env.prod" ]; then
        echo "Adminer: http://localhost:${ADMINER_PORT:-8080}"
        echo ""
        echo "IMPORTANTE: Adminer requiere credenciales de la base de datos."
    else
        echo "phpMyAdmin: http://localhost:${PHPMYADMIN_PORT:-8080}"
    fi
    echo
    echo "Press any key to view logs..."
    read -n 1 -s
    echo
    echo "Showing real-time logs..."
    echo "Press Ctrl+C to exit"
    docker compose $COMPOSE_FILES logs -f
}

# Function to restart services with specific environment
run_restart_env() {
    # Extraer el environment del parámetro restart:env
    RESTART_ENV="${ARG#restart:}"
    echo "Restarting services with environment: $RESTART_ENV"
    
    # Validar que el environment sea válido
    if [[ "$RESTART_ENV" != "dev" && "$RESTART_ENV" != "stg" && "$RESTART_ENV" != "prod" ]]; then
        echo "Error: Invalid environment '$RESTART_ENV'. Valid options: dev, stg, prod"
        exit 1
    fi
    
    # Determinar archivo de environment y configuración
    if [ "$RESTART_ENV" = "dev" ]; then
        ENV_FILE=".env.dev"
        ENV_NAME="development"
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.dev.yml"
    elif [ "$RESTART_ENV" = "stg" ]; then
        ENV_FILE=".env.stg"
        ENV_NAME="staging"
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.stg.yml"
    elif [ "$RESTART_ENV" = "prod" ]; then
        ENV_FILE=".env.prod"
        ENV_NAME="production"
        COMPOSE_FILES="-f docker-compose.yml -f docker-compose.prod.yml"
        export COMPOSE_PROFILES=production
    fi
    
    # Verificar que el archivo de environment existe
    if [ ! -f "$ENV_FILE" ]; then
        echo "Error: Environment file '$ENV_FILE' not found!"
        echo "Please create the file or use a different environment."
        exit 1
    fi
    
    echo "Using environment file: $ENV_FILE ($ENV_NAME)"
    
    # Eliminar .env existente y copiar el archivo de environment
    if [ -f ".env" ]; then
        echo "Removing existing .env file..."
        rm ".env"
    fi
    
    echo "Copying $ENV_FILE to .env..."
    cp "$ENV_FILE" ".env"
    echo "Environment variables loaded from $ENV_FILE"
    
    # Load environment variables
    set -a
    source "$ENV_FILE"
    set +a
    
    # Parar SOLO servicios de la aplicación (frontend/backend), NO MySQL
    echo "Stopping application services (frontend/backend) only..."
    docker compose $COMPOSE_FILES --env-file "$ENV_FILE" stop frontend backend 2>/dev/null || true
    docker compose $COMPOSE_FILES --env-file "$ENV_FILE" rm -f frontend backend 2>/dev/null || true
    
    # Asegurar que DB_HOST esté configurado correctamente
    export DB_HOST="${DB_HOST:-mysql_db}"
    
    # Levantar DB primero
    echo "Asegurando stack DB separado..."
    if [ "$RESTART_ENV" = "prod" ]; then
        # En producción, levantar MySQL y Adminer juntos
        docker compose -p strategal-db-prod $COMPOSE_FILES --env-file "$ENV_FILE" up -d mysql_db adminer
        ensure_manager_healthy "strategal-db-prod" "$COMPOSE_FILES" "$ENV_FILE" "adminer"
        # Esperar a que MySQL esté saludable
        echo "Esperando a que MySQL esté saludable..."
        sleep 5
        MAX_ATTEMPTS=60
        ATTEMPT=0
        while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
            if docker compose -p strategal-db-prod $COMPOSE_FILES --env-file "$ENV_FILE" ps mysql_db --format json 2>/dev/null | grep -q "healthy"; then
                echo "MySQL está saludable y listo!"
                break
            fi
            ATTEMPT=$((ATTEMPT + 1))
            if [ $((ATTEMPT % 5)) -eq 0 ]; then
                echo "Esperando... (intento $ATTEMPT/$MAX_ATTEMPTS)"
            fi
            sleep 2
        done
    elif [ "$RESTART_ENV" = "stg" ]; then
        ensure_mysql_healthy "strategal-db-stg" "$COMPOSE_FILES" "$ENV_FILE"
        docker compose -p strategal-db-stg $COMPOSE_FILES --env-file "$ENV_FILE" up -d phpmyadmin
        ensure_manager_healthy "strategal-db-stg" "$COMPOSE_FILES" "$ENV_FILE" "phpmyadmin"
    else
        ensure_mysql_healthy "strategal-db" "$COMPOSE_FILES" "$ENV_FILE"
        docker compose -p strategal-db $COMPOSE_FILES --env-file "$ENV_FILE" up -d phpmyadmin
        ensure_manager_healthy "strategal-db" "$COMPOSE_FILES" "$ENV_FILE" "phpmyadmin"
    fi
    
    # Levantar servicios con rebuild usando --env-file
    echo "Starting services with rebuild..."
    docker compose $COMPOSE_FILES --env-file "$ENV_FILE" up -d --build backend frontend
    
    # Conectar backend a la red de MySQL para comunicación entre redes
    if [ "$RESTART_ENV" = "prod" ]; then
        connect_backend_to_mysql_network "strategal-db-prod"
    elif [ "$RESTART_ENV" = "stg" ]; then
        connect_backend_to_mysql_network "strategal-db-stg"
    else
        connect_backend_to_mysql_network "strategal-db"
    fi

    
    # Reiniciar backend para que tome la nueva configuración de red
    echo "Restarting backend to apply network configuration..."
    docker restart strategal_backend 2>/dev/null || echo "Backend restart skipped"
    
    echo
    echo "Services restarted successfully!"
    echo "Environment: $ENV_NAME"
    echo "Frontend: http://localhost:${FRONTEND_PORT:-4205}"
    echo "Backend:  http://localhost:${BACKEND_PORT:-3000}/api"
    echo "Database: localhost:${DB_PORT:-3306}"
    if [ "$RESTART_ENV" = "prod" ]; then
        echo "Adminer: http://localhost:${ADMINER_PORT:-8080}"
        echo ""
        echo "IMPORTANTE: Adminer requiere credenciales de la base de datos."
    else
        echo "phpMyAdmin: http://localhost:${PHPMYADMIN_PORT:-8080}"
    fi
    echo
    echo "Press any key to view logs..."
    read -n 1 -s
    echo
    echo "Showing real-time logs..."
    echo "Press Ctrl+C to exit"
    docker compose $COMPOSE_FILES logs -f
}

# Function to stop all services
run_stop() {
    echo "Stopping all services..."
    docker compose down
    docker compose -p strategal-db down
    echo "All services stopped"
}

# Function to stop only app services
run_stopapp() {
    echo "Stopping only app services (frontend/backend)..."
    docker compose down
    echo "App services stopped"
}

# Function to stop only DB stack
run_stopdb() {
    echo "Stopping only DB stack (mysql/phpmyadmin)..."
    docker compose -p strategal-db down
    echo "DB stack stopped"
}

# Function to clean all containers
run_clean() {
    echo "Limpiando todos los contenedores (mysql_db, phpmyadmin, backend, frontend)..."
    echo ""
    
    # Detener contenedores principales
    echo "Deteniendo contenedores del proyecto principal..."
    docker stop strategal_backend strategal_frontend 2>/dev/null || true
    docker rm -f strategal_backend strategal_frontend 2>/dev/null || true
    
    # Detener contenedores de base de datos (intentando ambos nombres de proyecto)
    echo "Deteniendo contenedores de base de datos..."
    
    # Proyecto strategal-db
    echo "Limpiando proyecto strategal-db..."
    docker compose -p strategal-db down 2>/dev/null || true

    echo "Limpiando proyecto strategal-db-stg..."
    docker compose -p strategal-db-stg down 2>/dev/null || true

    echo "Limpiando proyecto strategal-db-prod..."
    docker compose -p strategal-db-prod down 2>/dev/null || true
    
    # Proyecto angulartemplate-db (legacy)
    echo "Limpiando proyecto angulartemplate-db (legacy)..."
    docker compose -p angulartemplate-db down 2>/dev/null || true
    
    # Limpieza agresiva por nombre de contenedor si algo quedó vivo
    echo "Limpieza final por nombres de contenedor..."
    for container in $(docker ps -a --filter "name=strategal" --format "{{.Names}}"); do
        echo "Eliminando: $container"
        docker rm -f "$container" 2>/dev/null || true
    done
    
    for container in $(docker ps -a --filter "name=angulartemplate" --format "{{.Names}}"); do
        echo "Eliminando: $container"
        docker rm -f "$container" 2>/dev/null || true
    done
    
    echo ""
    echo "Limpieza completada. Todos los contenedores relacionados han sido eliminados."
    echo "Ahora puedes ejecutar './deploy.sh dev|stg|prod' para recrearlos desde cero."
}

# Main script logic
case "$ARG" in
    "help")
        show_help
        ;;
        "dev")
        run_dev
            ;;
        "stg")
        run_stg
            ;;
        "prod")
        run_prod
        ;;
    "restart")
        run_restart
        ;;
    "restart:"*)
        run_restart_env
            ;;
        "stop")
        run_stop
        ;;
    "stopapp")
        run_stopapp
        ;;
    "stopdb")
        run_stopdb
        ;;
    "clean")
        run_clean
        ;;
    *)
        echo "Unknown command: $ARG"
        echo "Use './deploy.sh help' for usage information"
        exit 1
            ;;
    esac
