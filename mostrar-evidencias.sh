#!/bin/bash

################################################################################
# SCRIPT DE EVIDENCIAS - STRATEGAL
# Imprime toda la información en terminal para capturas de pantalla
################################################################################

# Colores
GREEN='\033[0;32m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m'
BOLD='\033[1m'

# Función para curl con timeout
curl_timeout() {
    local timeout_sec=$1
    shift
    if command -v timeout >/dev/null 2>&1; then
        timeout "$timeout_sec" curl -s --max-time "$timeout_sec" "$@" 2>/dev/null
    else
        curl -s --max-time "$timeout_sec" "$@" 2>/dev/null
    fi
}

clear
echo ""
echo "================================================================================"
echo -e "${BOLD}EVIDENCIAS DE INSTALACION Y PUESTA EN MARCHA - STRATEGAL${NC}"
echo -e "${BOLD}Jarabesoft - Sistema de Gestión Legal${NC}"
echo "================================================================================"
echo -e "Fecha: ${CYAN}$(date '+%Y-%m-%d %H:%M:%S')${NC}"
echo ""

################################################################################
# 1. INFORMACION DEL SERVIDOR
################################################################################
echo "================================================================================"
echo -e "${BOLD}1. INFORMACION DEL SERVIDOR${NC}"
echo "================================================================================"
echo -e "${GREEN}Hostname:${NC} $(hostname)"
echo -e "${GREEN}Usuario:${NC} $(whoami)"
echo -e "${GREEN}Sistema:${NC} $(uname -a)"
if [ -f /etc/os-release ]; then
    echo -e "${GREEN}OS:${NC} $(grep PRETTY_NAME /etc/os-release | cut -d'"' -f2)"
fi
echo -e "${GREEN}Uptime:${NC} $(uptime | awk -F'up ' '{print $2}' | awk -F',' '{print $1}')"
echo ""

# IP Pública
PUBLIC_IP=$(curl_timeout 5 ifconfig.me || curl_timeout 5 ipinfo.io/ip || echo "No disponible")
echo -e "${GREEN}IP Publica:${NC} ${YELLOW}${PUBLIC_IP}${NC}"
echo ""

# IPs Locales
echo -e "${GREEN}IPs Locales:${NC}"
hostname -I 2>/dev/null || ip addr show | grep "inet " | grep -v "127.0.0.1" | awk '{print $2}' | cut -d'/' -f1 || echo "No disponible"
echo ""

################################################################################
# 2. DOCKER - CONTENEDORES Y NUMERO DE SERIE
################################################################################
echo "================================================================================"
echo -e "${BOLD}2. CONTENEDORES DOCKER (NUMERO DE SERIE)${NC}"
echo "================================================================================"
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "Docker no disponible"
echo ""

echo -e "${BOLD}Container IDs (Identificadores Unicos):${NC}"
docker ps --no-trunc --format "{{.Names}}: {{.ID}}" 2>/dev/null | head -10 || echo "No disponible"
echo ""

echo -e "${BOLD}Imagenes Docker:${NC}"
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.ID}}" | grep -E "strategal|angular|nest|REPOSITORY" || docker images | head -10 || echo "No disponible"
echo ""

################################################################################
# 3. VERSION DEL SOFTWARE (NUMERO DE SERIE)
################################################################################
echo "================================================================================"
echo -e "${BOLD}3. VERSION DEL SOFTWARE (NUMERO DE SERIE)${NC}"
echo "================================================================================"

# Desde package.json
if [ -f "angular/package.json" ]; then
    ANGULAR_VERSION=$(grep '"version"' angular/package.json | head -1 | cut -d'"' -f4)
    echo -e "${GREEN}Frontend (Angular):${NC} v${ANGULAR_VERSION}"
fi

if [ -f "nest/package.json" ]; then
    NEST_VERSION=$(grep '"version"' nest/package.json | head -1 | cut -d'"' -f4)
    echo -e "${GREEN}Backend (NestJS):${NC} v${NEST_VERSION}"
fi
echo ""

# Desde runtime
echo -e "${BOLD}Version desde Backend (Runtime):${NC}"
HEALTH_RESPONSE=$(curl_timeout 3 http://localhost:3000/health)
if [ -n "$HEALTH_RESPONSE" ]; then
    echo "$HEALTH_RESPONSE" | grep -o '"version":"[^"]*"' | cut -d'"' -f4 || echo "1.0.0"
    echo "$HEALTH_RESPONSE" | grep -o '"service":"[^"]*"' | cut -d'"' -f4 || echo ""
else
    echo "Backend no accesible"
fi
echo ""

################################################################################
# 4. HEALTH CHECK Y SYSTEM INFO
################################################################################
echo "================================================================================"
echo -e "${BOLD}4. HEALTH CHECK - ESTADO DEL SISTEMA${NC}"
echo "================================================================================"

echo -e "${BOLD}Endpoint: /health${NC}"
HEALTH=$(curl_timeout 5 http://localhost:3000/health)
if [ -n "$HEALTH" ]; then
    echo "$HEALTH" | python3 -m json.tool 2>/dev/null || echo "$HEALTH"
else
    echo "No accesible"
fi
echo ""

echo -e "${BOLD}Endpoint: /api/info${NC}"
INFO=$(curl_timeout 5 http://localhost:3000/api/info)
if [ -n "$INFO" ]; then
    echo "$INFO" | python3 -m json.tool 2>/dev/null || echo "$INFO"
else
    echo "No accesible"
fi
echo ""

################################################################################
# 5. LOGS DE SERVICIOS
################################################################################
echo "================================================================================"
echo -e "${BOLD}5. LOGS DE INICIO - BACKEND${NC}"
echo "================================================================================"
BACKEND_CONTAINER=$(docker ps --format "{{.Names}}" | grep -i backend | head -1)
if [ -z "$BACKEND_CONTAINER" ]; then
    BACKEND_CONTAINER="strategal_backend"
fi

echo -e "${GREEN}Contenedor:${NC} $BACKEND_CONTAINER"
echo ""
docker logs "$BACKEND_CONTAINER" --tail 30 2>/dev/null || echo "No se pudieron obtener logs"
echo ""

################################################################################
# 6. RECURSOS DEL SERVIDOR
################################################################################
echo "================================================================================"
echo -e "${BOLD}6. RECURSOS DEL SERVIDOR${NC}"
echo "================================================================================"

echo -e "${BOLD}Espacio en Disco:${NC}"
df -h | head -6
echo ""

echo -e "${BOLD}Memoria RAM:${NC}"
free -h 2>/dev/null || cat /proc/meminfo | grep -E "MemTotal|MemAvailable" | head -2
echo ""

echo -e "${BOLD}CPU:${NC}"
lscpu 2>/dev/null | grep -E "Model name|CPU\(s\)|Architecture" | head -5 || cat /proc/cpuinfo | grep "model name" | head -1
echo ""

################################################################################
# 7. URLs DE ACCESO
################################################################################
echo "================================================================================"
echo -e "${BOLD}7. URLs DE ACCESO DESDE INTERNET${NC}"
echo "================================================================================"
if [ "$PUBLIC_IP" != "No disponible" ] && [ -n "$PUBLIC_IP" ]; then
    echo -e "${YELLOW}Backend Health:${NC} http://${PUBLIC_IP}:3000/health"
    echo -e "${YELLOW}Backend Info:${NC} http://${PUBLIC_IP}:3000/api/info"
    echo -e "${YELLOW}Frontend:${NC} http://${PUBLIC_IP}:4205"
    echo -e "${YELLOW}phpMyAdmin:${NC} http://${PUBLIC_IP}:8080"
else
    echo "IP publica no disponible"
    echo "Ejecuta: curl ifconfig.me"
fi
echo ""

################################################################################
# 8. RESUMEN - NUMERO DE SERIE COMPLETO
################################################################################
echo "================================================================================"
echo -e "${BOLD}8. RESUMEN - NUMERO DE SERIE / IDENTIFICADOR UNICO${NC}"
echo "================================================================================"
VERSION=$(echo "$HEALTH_RESPONSE" | grep -o '"version":"[^"]*"' | cut -d'"' -f4 || echo "1.0.0")
echo -e "${GREEN}Version del Software:${NC} ${BOLD}${VERSION}${NC}"
echo -e "${GREEN}Hostname del Servidor:${NC} ${BOLD}$(hostname)${NC}"
echo -e "${GREEN}IP Publica:${NC} ${BOLD}${PUBLIC_IP}${NC}"
echo ""
echo -e "${GREEN}Container IDs (Docker):${NC}"
docker ps --format "  {{.Names}}: {{.ID}}" 2>/dev/null | head -5 || echo "  No disponible"
echo ""

echo "================================================================================"
echo -e "${CYAN}Fecha de captura: $(date '+%Y-%m-%d %H:%M:%S')${NC}"
echo "================================================================================"
echo ""

