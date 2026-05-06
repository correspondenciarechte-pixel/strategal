@echo off
setlocal enabledelayedexpansion

echo Strategal Deployment Script Wrapper
echo =========================================
echo Delegating to deploy.sh using Bash...
echo.

set "BASH_EXE=C:\Program Files\Git\bin\bash.exe"

if exist "%BASH_EXE%" (
    "%BASH_EXE%" deploy.sh %*
    exit /b %ERRORLEVEL%
) else (
    echo Git Bash not found at "%BASH_EXE%".
    echo Attempting to run with WSL...
    wsl ./deploy.sh %*
    if errorlevel 1 (
        echo WSL failed or not found. Please run deploy.sh manually using Git Bash, WSL, or an equivalent bash environment.
        pause
        exit /b 1
    )
    exit /b %ERRORLEVEL%
)
