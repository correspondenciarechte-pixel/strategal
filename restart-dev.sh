#!/bin/bash

echo "========================================"
echo "Reiniciando contenedores de desarrollo..."
echo "========================================"

echo
echo "Matando procesos en puertos utilizados..."
echo "Matando procesos en puerto 3000 (Backend)..."
lsof -ti:3000 | xargs kill -9 2>/dev/null || true
echo "Matando procesos en puerto 4200 (Frontend)..."
lsof -ti:4200 | xargs kill -9 2>/dev/null || true
echo "Matando procesos en puerto 3306 (MySQL)..."
lsof -ti:3306 | xargs kill -9 2>/dev/null || true
echo "Matando procesos en puerto 8080 (phpMyAdmin)..."
lsof -ti:8080 | xargs kill -9 2>/dev/null || true

echo
echo "Matando contenedores Docker que usen estos puertos..."
docker ps -q | xargs docker stop 2>/dev/null || true

echo
echo "Deteniendo contenedores..."
docker compose -f docker-compose.yml -f docker-compose.dev.yml down

echo
echo "Limpiando contenedores y volúmenes..."
docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v

echo
echo "Reconstruyendo imágenes..."
docker compose -f docker-compose.yml -f docker-compose.dev.yml build --no-cache

echo
echo "Iniciando contenedores..."
echo "Copiando .env.dev a .env..."
rm -f .env
cp .env.dev .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

echo
echo "========================================"
echo "Contenedores reiniciados exitosamente!"
echo "========================================"
echo
echo "Backend: http://localhost:3000"
echo "Frontend: http://localhost:4200"
echo "PhpMyAdmin: http://localhost:8080"
echo
echo "Presiona Enter para ver los logs..."
read

echo
echo "Mostrando logs en tiempo real..."
echo "Presiona Ctrl+C para salir"
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f
