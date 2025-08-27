#!/usr/bin/env ts-node

/**
 * Script de inicialización de base de datos
 * Uso: npm run init-db
 * 
 * Este script se ejecuta automáticamente al iniciar la aplicación,
 * pero también se puede ejecutar manualmente si es necesario.
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { SeedService } from './seed.service';

async function initDatabase() {
    let app;
    
    try {
        console.log('🚀 Iniciando aplicación para seeding de base de datos...');
        
        // Crear contexto de aplicación sin iniciar el servidor HTTP
        app = await NestFactory.createApplicationContext(AppModule);
        
        // Obtener el servicio de seeding
        const seedService = app.get(SeedService);
        
        console.log('🌱 Ejecutando seeding manual...');
        
        // Ejecutar seeding
        await seedService.runManualSeeding();
        
        console.log('✅ Inicialización completada exitosamente!');
        
    } catch (error) {
        console.error('❌ Error durante la inicialización:', error);
        process.exit(1);
    } finally {
        if (app) {
            await app.close();
        }
    }
}

// Ejecutar solo si se llama directamente
if (require.main === module) {
    initDatabase();
}
