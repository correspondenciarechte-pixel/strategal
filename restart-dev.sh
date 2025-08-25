#!/bin/bash

echo "========================================"
echo "Reiniciando contenedores de desarrollo..."
echo "========================================"

echo
echo "Deteniendo contenedores..."
docker-compose -f docker-compose.yml -f docker-compose.dev.yml down

echo
echo "Limpiando contenedores y volúmenes..."
docker-compose -f docker-compose.yml -f docker-compose.dev.yml down -v

echo
echo "Reconstruyendo imágenes..."
docker-compose -f docker-compose.yml -f docker-compose.dev.yml build --no-cache

echo
echo "Iniciando contenedores..."
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

echo
echo "========================================"
echo "Contenedores reiniciados exitosamente!"
echo "========================================"
echo
echo "Backend: http://localhost:3000"
echo "Frontend: http://localhost:4201"
echo "PhpMyAdmin: http://localhost:8080"
echo
echo "Presiona Enter para ver los logs..."
read

echo
echo "Mostrando logs en tiempo real..."
echo "Presiona Ctrl+C para salir"
docker-compose -f docker-compose.yml -f docker-compose.dev.yml logs -f
