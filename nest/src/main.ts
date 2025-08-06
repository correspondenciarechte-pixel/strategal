import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  
  // ✅ Enable CORS for Angular frontend
  const corsOrigins = configService.get('CORS_ORIGINS')?.split(',') || ['http://localhost:4200'];
  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
  });
  
  app.setGlobalPrefix('api');
  app.useGlobalPipes( 
    new ValidationPipe({
      transform: true, 
      whitelist: true,
      forbidNonWhitelisted: true,
    })
  );
  
  // ✅ Swagger documentation setup
  const config = new DocumentBuilder()
    .setTitle(configService.get('APP_NAME') || 'Auth Template API')
    .setDescription(configService.get('APP_DESCRIPTION') || 'Secure authentication API')
    .setVersion(configService.get('APP_VERSION') || '1.0.0')
    .addBearerAuth()
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);
  
  const port = configService.get('PORT') || 3000;
  await app.listen(port);
  
  console.log(`🚀 Backend server running on: http://localhost:${port}/api`);
  console.log(`📚 API documentation available at: http://localhost:${port}/api/docs`);
}
bootstrap();
