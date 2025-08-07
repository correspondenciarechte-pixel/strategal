import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');
  
  // ✅ Environment-based CORS configuration
  const corsOrigins = configService.get('CORS_ORIGINS')?.split(',') || [
    'http://localhost:4200',
    'http://127.0.0.1:4200',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
  ];
  const isProduction = configService.get('NODE_ENV') === 'production';
  
  // ✅ Enhanced CORS configuration for development
  app.enableCors({
    origin: isProduction ? corsOrigins : (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, postman)
      if (!origin) return callback(null, true);
      
      // Allow localhost and 127.0.0.1 with any port in development
      if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
        return callback(null, true);
      }
      
      // Check if origin is in allowed list
      if (corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      return callback(new Error('Not allowed by CORS'), false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'Cache-Control',
      'Pragma'
    ],
    exposedHeaders: ['Authorization'],
    credentials: true,
    preflightContinue: false,
    optionsSuccessStatus: 204
  });
  
  // ✅ Environment-based API prefix
  const apiPrefix = configService.get('API_PREFIX') || 'api';
  app.setGlobalPrefix(apiPrefix);

  // ✅ Additional CORS middleware for complex requests
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', req.headers.origin);
    res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,PATCH,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Cache-Control, Pragma');
    res.header('Access-Control-Allow-Credentials', 'true');
    
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
    } else {
      next();
    }
  });
  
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
      customSiteTitle: 'Auth Template API Documentation',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }
  
  const port = configService.get('PORT') || 3000;
  const host = configService.get('HOST') || 'localhost';
  
  await app.listen(port, host);
  
  console.log(`🚀 Backend server running on: http://${host}:${port}/${apiPrefix}`);
  console.log(`🌍 Environment: ${configService.get('NODE_ENV') || 'development'}`);
  
  if (!isProduction) {
    console.log(`📚 API documentation available at: http://${host}:${port}/${apiPrefix}/docs`);
  }
}
bootstrap();
