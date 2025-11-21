#!/bin/bash

################################################################################
# GENERADOR COMPLETO DE EVIDENCIAS - STRATEGAL
# Jarabesoft - Para comprobación de uso de recursos de gobierno
################################################################################

# No usar set -e para que continúe aunque haya errores en algunos comandos

# Función para curl con timeout (compatible con sistemas sin comando timeout)
curl_timeout() {
    local timeout_sec=$1
    shift
    # Si timeout está disponible, usarlo
    if command -v timeout >/dev/null 2>&1; then
        timeout "$timeout_sec" curl -s --max-time "$timeout_sec" "$@" 2>/dev/null
    else
        # Si no, usar --max-time de curl directamente
        curl -s --max-time "$timeout_sec" "$@" 2>/dev/null
    fi
}

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Función para imprimir headers
print_header() {
    echo ""
    echo -e "${BLUE}${BOLD}========================================${NC}"
    echo -e "${BLUE}${BOLD}$1${NC}"
    echo -e "${BLUE}${BOLD}========================================${NC}"
    echo ""
}

# Función para imprimir éxito
print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

# Función para imprimir info
print_info() {
    echo -e "${CYAN}ℹ${NC} $1"
}

# Función para imprimir advertencia
print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Función para imprimir error
print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Crear directorio de salida
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
OUTPUT_DIR="evidencia_strategal_${TIMESTAMP}"
mkdir -p "$OUTPUT_DIR"

print_header "GENERADOR DE EVIDENCIAS - STRATEGAL"
echo -e "${BOLD}Proyecto:${NC} Strategal - Sistema de Gestión Legal"
echo -e "${BOLD}Desarrollado por:${NC} Jarabesoft"
echo -e "${BOLD}Fecha de generación:${NC} $(date '+%Y-%m-%d %H:%M:%S')"
echo -e "${BOLD}Directorio de salida:${NC} $OUTPUT_DIR"
echo ""

################################################################################
# SECCIÓN 1: INFORMACIÓN DEL SERVIDOR (CRÍTICO)
################################################################################

print_header "1. EVIDENCIA DE SERVIDOR (PRIORITARIO)"

# 1.1 Hostname y Sistema
print_info "Obteniendo información del hostname y sistema..."
{
    echo "========================================"
    echo "INFORMACIÓN DEL SERVIDOR"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== HOSTNAME ==="
    hostname
    echo ""
    echo "=== HOSTNAME COMPLETO ==="
    hostname -f 2>/dev/null || hostname
    echo ""
    echo "=== SISTEMA OPERATIVO ==="
    uname -a
    echo ""
    if [ -f /etc/os-release ]; then
        echo "=== INFORMACIÓN DEL OS ==="
        cat /etc/os-release
        echo ""
    fi
    echo "=== USUARIO ACTUAL ==="
    whoami
    echo ""
    echo "=== UPTIME ==="
    uptime
    echo ""
    echo "=== PROMPT ACTUAL ==="
    echo "Usuario@Hostname: $(whoami)@$(hostname)"
    echo "Directorio: $(pwd)"
} > "$OUTPUT_DIR/01_servidor_hostname_sistema.txt" 2>&1
print_success "Información del servidor capturada"

# 1.2 IP Pública y Red
print_info "Obteniendo información de red e IP pública..."
# Timeout de 5 segundos para obtener IP pública
PUBLIC_IP=$(curl_timeout 5 ifconfig.me || curl_timeout 5 ipinfo.io/ip || echo "No disponible")
{
    echo "========================================"
    echo "CONFIGURACIÓN DE RED"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== IP PÚBLICA ==="
    echo "$PUBLIC_IP"
    echo ""
    echo "=== IPs LOCALES ==="
    hostname -I 2>/dev/null || ip addr show | grep "inet " | grep -v "127.0.0.1" || echo "No disponible"
    echo ""
    echo "=== INTERFACES DE RED ==="
    ip addr show 2>/dev/null || ifconfig 2>/dev/null || echo "Comando no disponible"
    echo ""
    echo "=== INFORMACIÓN DE IP PÚBLICA ==="
    curl_timeout 3 ipinfo.io/json | head -30 || echo "No disponible (timeout o no accesible)"
} > "$OUTPUT_DIR/02_servidor_red_ips.txt" 2>&1
print_success "Información de red capturada - IP Pública: $PUBLIC_IP"

# 1.3 Proveedor Cloud (si aplica)
print_info "Verificando proveedor cloud..."
{
    echo "========================================"
    echo "INFORMACIÓN DE PROVEEDOR CLOUD"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== AWS EC2 (si aplica) ==="
    # Timeout muy corto (1 segundo) para evitar que se quede trabado
    echo "Verificando AWS EC2..."
    if curl_timeout 1 http://169.254.169.254/latest/meta-data/instance-id >/dev/null 2>&1; then
        echo "Instance ID: $(curl_timeout 1 http://169.254.169.254/latest/meta-data/instance-id || echo 'N/A')"
        echo "Public IP: $(curl_timeout 1 http://169.254.169.254/latest/meta-data/public-ipv4 || echo 'N/A')"
        echo "Instance Type: $(curl_timeout 1 http://169.254.169.254/latest/meta-data/instance-type || echo 'N/A')"
    else
        echo "No es AWS EC2 (timeout o no accesible)"
    fi
    echo ""
    echo "=== DigitalOcean (si aplica) ==="
    echo "Verificando DigitalOcean..."
    if curl_timeout 1 http://169.254.169.254/metadata/v1/id >/dev/null 2>&1; then
        echo "Droplet ID: $(curl_timeout 1 http://169.254.169.254/metadata/v1/id || echo 'N/A')"
        echo "Public IP: $(curl_timeout 1 http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address || echo 'N/A')"
    else
        echo "No es DigitalOcean (timeout o no accesible)"
    fi
    echo ""
    echo "Nota: Si no aparece información arriba, el servidor no es AWS EC2 ni DigitalOcean"
    echo "Esto es normal si el servidor es de otro proveedor o servidor propio."
} > "$OUTPUT_DIR/03_servidor_proveedor_cloud.txt" 2>&1
print_success "Información de proveedor cloud capturada"

# 1.4 Recursos del Servidor
print_info "Obteniendo información de recursos del servidor..."
{
    echo "========================================"
    echo "RECURSOS DEL SERVIDOR"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== ESPACIO EN DISCO ==="
    df -h
    echo ""
    echo "=== MEMORIA RAM ==="
    free -h 2>/dev/null || cat /proc/meminfo | head -15
    echo ""
    echo "=== CPU ==="
    lscpu 2>/dev/null | head -40 || cat /proc/cpuinfo | grep -E "model name|processor" | head -15
} > "$OUTPUT_DIR/04_servidor_recursos.txt" 2>&1
print_success "Recursos del servidor capturados"

################################################################################
# SECCIÓN 2: DOCKER Y CONTENEDORES
################################################################################

print_header "2. EVIDENCIA DE INSTALACIÓN DOCKER"

# 2.1 Estado de Contenedores
print_info "Obteniendo estado de contenedores Docker..."
{
    echo "========================================"
    echo "CONTENEDORES DOCKER"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== TODOS LOS CONTENEDORES ==="
    docker ps -a
    echo ""
    echo "=== CONTENEDORES ACTIVOS (formato tabla) ==="
    docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
    echo ""
    echo "=== INFORMACIÓN DETALLADA (docker-compose) ==="
    docker-compose ps 2>/dev/null || echo "docker-compose no disponible"
    echo ""
    echo "=== CONTAINER IDs COMPLETOS (NÚMERO DE SERIE) ==="
    docker ps --no-trunc --format "table {{.Names}}\t{{.ID}}\t{{.Image}}"
} > "$OUTPUT_DIR/05_docker_contenedores.txt" 2>&1
print_success "Estado de contenedores capturado"

# 2.2 Imágenes Docker
print_info "Obteniendo información de imágenes Docker..."
{
    echo "========================================"
    echo "IMÁGENES DOCKER"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== IMÁGENES DE STRATEGAL ==="
    docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.ID}}\t{{.Size}}" | grep -E "strategal|angular|nest|REPOSITORY" || docker images | grep -E "strategal|angular|nest"
    echo ""
    echo "=== TODAS LAS IMÁGENES ==="
    docker images
} > "$OUTPUT_DIR/06_docker_imagenes.txt" 2>&1
print_success "Información de imágenes capturada"

# 2.3 Información de Docker
print_info "Obteniendo información del sistema Docker..."
{
    echo "========================================"
    echo "INFORMACIÓN DEL SISTEMA DOCKER"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== DOCKER INFO ==="
    docker info 2>/dev/null | head -60 || echo "Docker no disponible"
    echo ""
    echo "=== ESTADO DE DOCKER SERVICE ==="
    systemctl status docker --no-pager -l 2>/dev/null || service docker status 2>/dev/null || echo "No se pudo obtener estado"
} > "$OUTPUT_DIR/07_docker_sistema.txt" 2>&1
print_success "Información del sistema Docker capturada"

################################################################################
# SECCIÓN 3: LOGS Y SERVICIOS
################################################################################

print_header "3. EVIDENCIA DE SERVICIOS Y LOGS"

# 3.1 Logs del Backend
print_info "Obteniendo logs del backend..."
BACKEND_CONTAINER=$(docker ps --format "{{.Names}}" | grep -i backend | head -1)
if [ -z "$BACKEND_CONTAINER" ]; then
    BACKEND_CONTAINER="strategal_backend"
    print_warning "No se encontró contenedor backend, intentando con: $BACKEND_CONTAINER"
fi

{
    echo "========================================"
    echo "LOGS DEL BACKEND"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Contenedor: $BACKEND_CONTAINER"
    echo ""
    docker logs "$BACKEND_CONTAINER" --tail 100 2>&1 || echo "No se pudieron obtener logs del contenedor $BACKEND_CONTAINER"
} > "$OUTPUT_DIR/08_logs_backend.txt" 2>&1
print_success "Logs del backend capturados"

# 3.2 Logs del Frontend
print_info "Obteniendo logs del frontend..."
FRONTEND_CONTAINER=$(docker ps --format "{{.Names}}" | grep -E "frontend|angular|nginx" | head -1)
if [ -z "$FRONTEND_CONTAINER" ]; then
    print_warning "No se encontró contenedor frontend"
    FRONTEND_CONTAINER=""
fi

if [ -n "$FRONTEND_CONTAINER" ]; then
    {
        echo "========================================"
        echo "LOGS DEL FRONTEND"
        echo "========================================"
        echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
        echo "Contenedor: $FRONTEND_CONTAINER"
        echo ""
        docker logs "$FRONTEND_CONTAINER" --tail 100 2>&1 || echo "No se pudieron obtener logs"
    } > "$OUTPUT_DIR/09_logs_frontend.txt" 2>&1
    print_success "Logs del frontend capturados"
else
    print_warning "No se capturaron logs del frontend (contenedor no encontrado)"
fi

# 3.3 Estado de Base de Datos
print_info "Verificando estado de base de datos..."
DB_CONTAINER=$(docker ps --format "{{.Names}}" | grep -E "mysql|db" | head -1)
if [ -z "$DB_CONTAINER" ]; then
    DB_CONTAINER="mysql_db"
fi

{
    echo "========================================"
    echo "ESTADO DE BASE DE DATOS"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Contenedor: $DB_CONTAINER"
    echo ""
    # Intentar verificar BD con timeout
    if command -v timeout >/dev/null 2>&1; then
        timeout 5 docker exec "$DB_CONTAINER" mysqladmin ping -h 127.0.0.1 -uroot -p"${MYSQL_ROOT_PASSWORD:***REMOVED***" 2>&1 || echo "No se pudo verificar BD. Verifica credenciales o que el contenedor esté corriendo."
    else
        docker exec "$DB_CONTAINER" mysqladmin ping -h 127.0.0.1 -uroot -p"${MYSQL_ROOT_PASSWORD:***REMOVED***" 2>&1 || echo "No se pudo verificar BD. Verifica credenciales o que el contenedor esté corriendo."
    fi
} > "$OUTPUT_DIR/10_estado_bd.txt" 2>&1
print_success "Estado de BD capturado"

################################################################################
# SECCIÓN 4: HEALTH CHECK Y API
################################################################################

print_header "4. EVIDENCIA DE FUNCIONAMIENTO (HEALTH CHECK)"

# 4.1 Health Check
print_info "Verificando health check del backend..."
{
    echo "========================================"
    echo "HEALTH CHECK - BACKEND"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== ENDPOINT: /health ==="
    HEALTH_RESPONSE=$(curl_timeout 5 http://localhost:3000/health)
    if [ -n "$HEALTH_RESPONSE" ]; then
        echo "$HEALTH_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$HEALTH_RESPONSE"
    else
        echo "No accesible - Backend puede no estar corriendo"
    fi
    echo ""
    echo ""
    echo "=== ENDPOINT: /api/info ==="
    INFO_RESPONSE=$(curl_timeout 5 http://localhost:3000/api/info)
    if [ -n "$INFO_RESPONSE" ]; then
        echo "$INFO_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$INFO_RESPONSE"
    else
        echo "No accesible - Backend puede no estar corriendo"
    fi
} > "$OUTPUT_DIR/11_health_check.txt" 2>&1

if curl_timeout 3 http://localhost:3000/health >/dev/null 2>&1; then
    print_success "Health check capturado - Backend funcionando"
else
    print_warning "Health check no accesible - Verifica que el backend esté corriendo"
fi

################################################################################
# SECCIÓN 5: VERSIONES Y NÚMERO DE SERIE
################################################################################

print_header "5. NÚMERO DE SERIE Y VERSIONES"

# 5.1 Versiones desde package.json
print_info "Obteniendo versiones del software..."
{
    echo "========================================"
    echo "VERSIONES DEL SOFTWARE"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "=== FRONTEND (Angular) ==="
    if [ -f "angular/package.json" ]; then
        grep -E '"name"|"version"' angular/package.json | head -2
    else
        echo "Archivo no encontrado"
    fi
    echo ""
    echo "=== BACKEND (NestJS) ==="
    if [ -f "nest/package.json" ]; then
        grep -E '"name"|"version"' nest/package.json | head -2
    else
        echo "Archivo no encontrado"
    fi
    echo ""
    echo "=== VERSIONES DESDE RUNTIME ==="
    echo "Health Check Version:"
    curl_timeout 3 http://localhost:3000/health | grep -o '"version":"[^"]*"' || echo "No disponible"
    echo ""
    echo "System Info Version:"
    curl_timeout 3 http://localhost:3000/api/info | grep -o '"version":"[^"]*"' || echo "No disponible"
} > "$OUTPUT_DIR/12_versiones_software.txt" 2>&1
print_success "Versiones capturadas"

# 5.2 Número de Serie Completo
print_info "Generando información de número de serie..."
{
    echo "========================================"
    echo "NÚMERO DE SERIE / IDENTIFICADOR ÚNICO"
    echo "========================================"
    echo "Fecha: $(date '+%Y-%m-%d %H:%M:%S')"
    echo ""
    echo "Para software desarrollado a medida, el 'número de serie' es:"
    echo ""
    echo "1. VERSIÓN DEL SOFTWARE:"
    VERSION=$(curl_timeout 3 http://localhost:3000/health | grep -o '"version":"[^"]*"' | cut -d'"' -f4 || echo "1.0.0")
    echo "   Versión: $VERSION"
    echo ""
    echo "2. HOSTNAME DEL SERVIDOR:"
    echo "   Hostname: $(hostname)"
    echo ""
    echo "3. IP PÚBLICA:"
    echo "   IP Pública: $PUBLIC_IP"
    echo ""
    echo "4. CONTAINER IDs (Identificadores únicos Docker):"
    docker ps --format "   {{.Names}}: {{.ID}}" 2>/dev/null | head -10 || echo "   No disponible"
    echo ""
    echo "5. BUILD DATE:"
    curl_timeout 3 http://localhost:3000/health | grep -o '"buildDate":"[^"]*"' || echo "   No disponible"
} > "$OUTPUT_DIR/13_numero_serie.txt" 2>&1
print_success "Información de número de serie generada"

################################################################################
# SECCIÓN 6: RESUMEN Y URLs DE ACCESO
################################################################################

print_header "6. GENERANDO RESUMEN Y URLs DE ACCESO"

# 6.1 Resumen Ejecutivo
{
    echo "========================================"
    echo "RESUMEN EJECUTIVO - EVIDENCIA STRATEGAL"
    echo "========================================"
    echo ""
    echo "Fecha de generación: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "Proyecto: Strategal - Sistema de Gestión Legal"
    echo "Desarrollado por: Jarabesoft"
    echo "Hostname del servidor: $(hostname)"
    echo "IP Pública: $PUBLIC_IP"
    echo ""
    echo "========================================"
    echo "ARCHIVOS GENERADOS"
    echo "========================================"
    echo ""
    echo "SERVIDOR:"
    echo "  01_servidor_hostname_sistema.txt - Hostname y sistema operativo"
    echo "  02_servidor_red_ips.txt - Configuración de red e IP pública"
    echo "  03_servidor_proveedor_cloud.txt - Información de proveedor cloud"
    echo "  04_servidor_recursos.txt - Recursos del servidor (CPU, RAM, disco)"
    echo ""
    echo "DOCKER:"
    echo "  05_docker_contenedores.txt - Estado de contenedores (CONTAINER IDs)"
    echo "  06_docker_imagenes.txt - Imágenes Docker construidas"
    echo "  07_docker_sistema.txt - Información del sistema Docker"
    echo ""
    echo "SERVICIOS:"
    echo "  08_logs_backend.txt - Logs de inicio del backend"
    echo "  09_logs_frontend.txt - Logs del frontend"
    echo "  10_estado_bd.txt - Estado de la base de datos"
    echo ""
    echo "FUNCIONAMIENTO:"
    echo "  11_health_check.txt - Health check y system info (NÚMERO DE SERIE)"
    echo ""
    echo "VERSIONES:"
    echo "  12_versiones_software.txt - Versiones del software"
    echo "  13_numero_serie.txt - Información completa de número de serie"
    echo ""
    echo "========================================"
    echo "URLs PARA CAPTURAS DESDE TU PC"
    echo "========================================"
    echo ""
    echo "IMPORTANTE: Abre estas URLs desde TU COMPUTADORA (no desde el servidor)"
    echo "para demostrar que el servidor es accesible desde internet."
    echo ""
    if [ "$PUBLIC_IP" != "No disponible" ] && [ -n "$PUBLIC_IP" ]; then
        echo "Backend Health Check:"
        echo "  http://${PUBLIC_IP}:3000/health"
        echo ""
        echo "Backend System Info (muestra número de serie):"
        echo "  http://${PUBLIC_IP}:3000/api/info"
        echo ""
        echo "Frontend:"
        echo "  http://${PUBLIC_IP}:4205"
        echo ""
        echo "phpMyAdmin:"
        echo "  http://${PUBLIC_IP}:8080"
    else
        echo "⚠️  No se pudo obtener IP pública automáticamente"
        echo "   Ejecuta: curl ifconfig.me"
        echo "   Luego usa: http://[TU_IP]:3000/health"
    fi
    echo ""
    echo "========================================"
    echo "CHECKLIST DE CAPTURAS DE PANTALLA"
    echo "========================================"
    echo ""
    echo "OBLIGATORIAS:"
    echo "  [ ] Terminal SSH mostrando usuario@hostname-servidor"
    echo "  [ ] Health check desde MI PC con IP pública en barra de direcciones"
    echo "  [ ] System info (/api/info) mostrando versión y hostname"
    echo "  [ ] Contenedores Docker corriendo (docker ps)"
    echo "  [ ] Container IDs visibles (número de serie Docker)"
    echo ""
    echo "RECOMENDADAS:"
    echo "  [ ] Frontend accesible desde IP pública"
    echo "  [ ] Footer de la aplicación mostrando versión"
    echo "  [ ] Swagger docs (http://[IP]:3000/api/docs)"
    echo "  [ ] phpMyAdmin con base de datos"
    echo ""
    echo ""
} > "$OUTPUT_DIR/00_RESUMEN_EJECUTIVO.txt"

print_success "Resumen ejecutivo generado"

################################################################################
# FINALIZACIÓN
################################################################################

print_header "GENERACIÓN COMPLETADA"

echo -e "${GREEN}${BOLD}✓ Todas las evidencias han sido generadas${NC}"
echo ""
echo -e "${BOLD}Directorio de salida:${NC} $OUTPUT_DIR"
echo -e "${BOLD}Total de archivos:${NC} $(ls -1 "$OUTPUT_DIR" | wc -l)"
echo ""
echo -e "${CYAN}${BOLD}PRÓXIMOS PASOS:${NC}"
echo ""
echo "1. Revisa el archivo: $OUTPUT_DIR/00_RESUMEN_EJECUTIVO.txt"
echo "2. Obtén tu IP pública: ${YELLOW}curl ifconfig.me${NC}"
echo "3. Abre las URLs desde TU PC (no desde el servidor)"
echo "4. Toma capturas de pantalla con la IP pública visible"
echo ""
echo -e "${YELLOW}${BOLD}IMPORTANTE:${NC} La evidencia más crítica es demostrar que"
echo "el servidor es accesible desde internet con IP pública."
echo ""

# Mostrar IP pública si está disponible
if [ "$PUBLIC_IP" != "No disponible" ] && [ -n "$PUBLIC_IP" ]; then
    echo -e "${GREEN}${BOLD}IP Pública detectada:${NC} $PUBLIC_IP"
    echo ""
    echo "Prueba estos URLs desde tu computadora:"
    echo "  http://${PUBLIC_IP}:3000/health"
    echo "  http://${PUBLIC_IP}:3000/api/info"
    echo "  http://${PUBLIC_IP}:4205"
fi

echo ""
print_success "Script completado exitosamente"

