@echo off
setlocal enabledelayedexpansion

REM Cargar variables desde .env si existe
if exist ".env" (
    echo Cargando configuración desde .env...
    for /f "tokens=1,2 delims==" %%a in (.env) do (
        set "%%a=%%b"
    )
) else (
    echo Archivo .env no encontrado, usando configuración por defecto...
)



echo ========================================
echo Reiniciando contenedores de desarrollo...
echo ========================================
echo.
echo Verificando que Docker esté corriendo...
docker info >nul 2>&1
if !errorlevel! neq 0 (
    echo Error: Docker no está corriendo!
    echo Por favor, abre Docker Desktop y espera a que se inicie completamente.
    pause
    exit /b 1
)
echo Docker está funcionando correctamente.
echo.
echo Configuración de puertos:
echo - Backend: %BACKEND_PORT%
echo - Frontend: %FRONTEND_PORT%
echo - MySQL: %DB_PORT%
echo - phpMyAdmin: %PHPMYADMIN_PORT%
echo.

echo.
echo Verificando archivo .env.dev...
if not exist ".env.dev" (
    echo Error: Archivo .env.dev no encontrado!
    echo Asegúrate de que el archivo .env.dev existe en el directorio actual.
    pause
    exit /b 1
)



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
if !errorlevel! neq 0 (
    echo Error: No se pudo copiar .env.dev a .env
    pause
    exit /b 1
)

echo Iniciando servicios...
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
if !errorlevel! neq 0 (
    echo Error: No se pudieron iniciar los contenedores!
    echo Revisa los logs de Docker para más detalles.
    pause
    exit /b 1
)

echo.
echo ========================================
echo Contenedores reiniciados exitosamente!
echo ========================================
echo.
echo Backend: http://localhost:%BACKEND_PORT%/api
echo Frontend: http://localhost:%FRONTEND_PORT%
echo PhpMyAdmin: http://localhost:%PHPMYADMIN_PORT%
echo.
echo Presiona cualquier tecla para ver los logs...
pause >nul

echo.
echo Mostrando logs en tiempo real...
echo Presiona Ctrl+C para salir
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f
