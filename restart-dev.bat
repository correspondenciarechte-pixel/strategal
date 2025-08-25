@echo off
echo ========================================
echo Reiniciando contenedores de desarrollo...
echo ========================================

echo.
echo Matando procesos en puertos utilizados...
echo Matando procesos en puerto 3000 (Backend)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do taskkill /f /pid %%a >nul 2>&1
echo Matando procesos en puerto 4200 (Frontend)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :4200') do taskkill /f /pid %%a >nul 2>&1
echo Matando procesos en puerto 3306 (MySQL)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3306') do taskkill /f /pid %%a >nul 2>&1
echo Matando procesos en puerto 8080 (phpMyAdmin)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8080') do taskkill /f /pid %%a >nul 2>&1

echo.
echo Deteniendo todos los contenedores Docker...
for /f "tokens=1" %%i in ('docker ps -q') do docker stop %%i >nul 2>&1

echo.
echo Deteniendo contenedores del proyecto...
docker compose -f docker-compose.yml -f docker-compose.dev.yml down

echo.
echo Limpiando contenedores y volúmenes...
docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v

echo.
echo Reconstruyendo imágenes...
docker compose -f docker-compose.yml -f docker-compose.dev.yml build --no-cache

echo.
echo Iniciando contenedores...
echo Copiando .env.dev a .env...
if exist ".env" del ".env"
copy ".env.dev" ".env"
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

echo.
echo ========================================
echo Contenedores reiniciados exitosamente!
echo ========================================
echo.
echo Backend: http://localhost:3000
echo Frontend: http://localhost:4200
echo PhpMyAdmin: http://localhost:8080
echo.
echo Presiona cualquier tecla para ver los logs...
pause >nul

echo.
echo Mostrando logs en tiempo real...
echo Presiona Ctrl+C para salir
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f
