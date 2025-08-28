-- Script de inicialización automática de MySQL
-- Se ejecuta cuando el contenedor de MySQL se inicia por primera vez

-- Crear la base de datos si no existe
CREATE DATABASE IF NOT EXISTS `strategal` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Usar la base de datos
USE `strategal`;

-- Crear usuario específico para la aplicación (opcional)
-- CREATE USER IF NOT EXISTS 'strategal_user'@'%' IDENTIFIED BY 'strategal_pass';
-- GRANT ALL PRIVILEGES ON `strategal`.* TO 'strategal_user'@'%';
-- FLUSH PRIVILEGES;

-- Mostrar confirmación
SELECT 'Database strategal created/verified successfully!' as Status;
