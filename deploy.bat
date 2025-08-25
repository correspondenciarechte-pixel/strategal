@echo off
echo Strategal Deployment Script
echo ==========================
echo.

if "%1"=="" (
    echo Usage: deploy-simple.bat [dev^|stg^|prod^|stop^|help]
    echo.
    echo Commands:
    echo   dev     - Start development environment
    echo   stg     - Start staging environment
    echo   prod    - Start production environment
    echo   stop    - Stop all services
    echo   help    - Show this help message
    goto :end
)

if "%1"=="help" (
    echo Usage: deploy-simple.bat [dev^|stg^|prod^|stop^|help]
    echo.
    echo Commands:
    echo   dev     - Start development environment
    echo   stg     - Start staging environment
    echo   prod    - Start production environment
    echo   stop    - Stop all services
    echo   help    - Show this help message
    goto :end
)

if "%1"=="dev" (
    echo Starting development environment...
    if exist ".env.dev" (
        echo Removing existing .env file...
        if exist ".env" del ".env"
        echo Copying .env.dev to .env...
        copy ".env.dev" ".env"
        echo Environment variables loaded from .env.dev
    ) else (
        echo Error: .env.dev file not found!
        goto :end
    )
    docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
    echo.
    echo Development environment started!
    echo Frontend: http://localhost:4201
    echo Backend:  http://localhost:3000/api
    echo Database: localhost:3306
    echo phpMyAdmin: http://localhost:8080
    echo.
    echo Presiona cualquier tecla para ver los logs...
    pause >nul
    echo.
    echo Mostrando logs en tiempo real...
    echo Presiona Ctrl+C para salir
    docker-compose -f docker-compose.yml -f docker-compose.dev.yml logs -f
    goto :end
)

if "%1"=="stg" (
    echo Starting staging environment...
    if exist ".env.stg" (
        echo Removing existing .env file...
        if exist ".env" del ".env"
        echo Copying .env.stg to .env...
        copy ".env.stg" ".env"
        echo Environment variables loaded from .env.stg
    ) else (
        echo Error: .env.stg file not found!
        goto :end
    )
    docker compose -f docker-compose.yml -f docker-compose.stg.yml up -d --build
    echo.
    echo Staging environment started!
    echo Frontend: http://localhost:4000
    echo Backend:  http://localhost:3000/api
    echo Database: localhost:3306
    echo phpMyAdmin: http://localhost:8080
    echo.
    echo Presiona cualquier tecla para ver los logs...
    pause >nul
    echo.
    echo Mostrando logs en tiempo real...
    echo Presiona Ctrl+C para salir
    docker-compose -f docker-compose.yml -f docker-compose.stg.yml logs -f
    goto :end
)

if "%1"=="prod" (
    echo Starting production environment...
    if exist ".env.prod" (
        echo Removing existing .env file...
        if exist ".env" del ".env"
        echo Copying .env.prod to .env...
        copy ".env.prod" ".env"
        echo Environment variables loaded from .env.prod
    ) else (
        echo Error: .env.prod file not found!
        goto :end
    )
    docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
    echo.
    echo Production environment started!
    echo Frontend: http://localhost:4000
    echo Backend:  http://localhost:3000/api
    echo Database: localhost:3306
    echo phpMyAdmin: http://localhost:8080
    echo.
    echo Presiona cualquier tecla para ver los logs...
    pause >nul
    echo.
    echo Mostrando logs en tiempo real...
    echo Presiona Ctrl+C para salir
    docker-compose -f docker-compose.yml -f docker-compose.prod.yml logs -f
    goto :end
)

if "%1"=="stop" (
    echo Stopping all services...
    docker-compose down
    echo All services stopped
    goto :end
)

echo Unknown command: %1
echo Use 'deploy-simple.bat help' for usage information

:end
echo.
pause
