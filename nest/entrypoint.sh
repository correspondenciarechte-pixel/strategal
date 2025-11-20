#!/bin/sh
set -e

# Crear directorios necesarios si no existen y darles permisos correctos
# Esto se ejecuta como root antes de cambiar al usuario nestjs
mkdir -p /usr/src/app/logs
mkdir -p /usr/src/app/uploadtemplates
mkdir -p /usr/src/app/uploads

# Cambiar permisos para que el usuario nestjs (UID 1001) pueda escribir
chown -R nestjs:nodejs /usr/src/app/logs
chown -R nestjs:nodejs /usr/src/app/uploadtemplates
chown -R nestjs:nodejs /usr/src/app/uploads

# Cambiar al usuario nestjs y ejecutar la aplicación
exec su-exec nestjs node dist/main
