import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');
  
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });
  
  // ✅ Environment-based CORS configuration
  const corsOrigins = configService.get('CORS_ORIGINS')?.split(',') || [
    'http://localhost:4205',
    'http://127.0.0.1:4200',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3000/api/docs',
    'http://127.0.0.1:3000/api/docs'
  ];
  const isProduction = configService.get('NODE_ENV') === 'production';
  
  // ✅ Environment-aware CORS configuration
  app.enableCors({
    origin: isProduction ? corsOrigins : true, 
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
    allowedHeaders: isProduction ? [
      'Origin',
      'X-Requested-With', 
      'Content-Type',
      'Accept',
      'Authorization',
      'Cache-Control',
      'Pragma'
    ] : '*', // Headers específicos en producción, todos en desarrollo
    exposedHeaders: ['Authorization'],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 200
  });
  
  // ✅ Environment-based API prefix
  const apiPrefix = configService.get('API_PREFIX') || 'api';
  app.setGlobalPrefix(apiPrefix);

  // ✅ Conditional CORS middleware (solo en desarrollo)
  if (!isProduction) {
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,PATCH,OPTIONS');
      res.header('Access-Control-Allow-Headers', '*');
      res.header('Access-Control-Allow-Credentials', 'true');
      
      if (req.method === 'OPTIONS') {
        res.sendStatus(200);
      } else {
        next();
      }
    });
  }
  
  // ✅ Global Exception Filter
  app.useGlobalFilters(new HttpExceptionFilter());
  
  // ✅ Global Interceptors
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new ResponseInterceptor(),
  );
  
  // ✅ Enhanced validation pipe with environment awareness
  app.useGlobalPipes( 
    new ValidationPipe({
      transform: true, 
      whitelist: true,
      forbidNonWhitelisted: true,
      disableErrorMessages: isProduction, // Hide detailed errors in production
      validateCustomDecorators: true,
    })
  );
  
  // ✅ Conditional Swagger setup (only in development)
  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle(configService.get('APP_NAME') || 'Auth Template API')
      .setDescription(configService.get('APP_DESCRIPTION') || 'Secure authentication API')
      .setVersion(configService.get('APP_VERSION') || '1.0.0')
      .addBearerAuth()
      .addTag('authentication', 'Authentication endpoints')
      .addTag('users', 'User management endpoints')
      .build();
    
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document, {
      customSiteTitle: 'Strategal API Documentation',
      swaggerOptions: {
        persistAuthorization: true,
        tryItOutEnabled: true,
        requestInterceptor: (req) => {
          // Fix CORS issues in Swagger
          req.headers['Access-Control-Allow-Origin'] = '*';
          return req;
        },
        responseInterceptor: (res) => {
          // Handle CORS in responses
          return res;
        }
      },
      customCss: `
        .swagger-ui .topbar { display: none }
        .swagger-ui .info { margin: 20px 0 }
      `
    });
  }
  
  const port = configService.get('PORT') || 3000;
  const host = configService.get('HOST') || '0.0.0.0';
  
  await app.listen(port, host);
  
  console.log(`🚀 Backend server running on: http://${host}:${port}/${apiPrefix}`);
  console.log(`🌍 Environment: ${configService.get('NODE_ENV') || 'development'}`);
  console.log(`🔒 CORS Mode: ${isProduction ? 'RESTRICTIVE (Production)' : 'PERMISSIVE (Development)'}`);
  
  if (!isProduction) {
    console.log(`📚 API documentation available at: http://${host}:${port}/${apiPrefix}/docs`);
    console.log(`⚠️  CORS permite TODOS los orígenes en desarrollo`);
  } else {
    console.log(`✅ CORS limitado a: ${corsOrigins.join(', ')}`);
  }
}
bootstrap();
