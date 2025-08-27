import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { UserAccessTokensModule } from './modules/user-access-tokens/user-access-tokens.module';
import { PasswordResetPinModule } from './modules/password-reset-pin/password-reset-pin.module';
import { RolesModule } from './modules/roles/roles.module';
import { RolesMappingModule } from './modules/roles-mapping/roles-mapping.module';
import { MailModule } from './modules/mail/mail.module';
import { FilesController } from './modules/files/files.controller';
import { FilesModule } from './modules/files/files.module';

@Module({
  imports: [
    // ✅ Configure environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      ignoreEnvFile: false,
    }),
    
    // ✅ Configure TypeORM with environment variables
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('DB_HOST') || 'localhost',
        port: parseInt(configService.get('DB_PORT')) || 3306,
        username: configService.get('DB_USERNAME') || 'root',
        password: configService.get('DB_PASSWORD') || '',
        database: configService.get('DB_DATABASE') || 'template',
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: configService.get('DB_SYNCHRONIZE') === 'true' || true,
        logging: configService.get('DB_LOGGING') === 'true' || false,
      }),
      inject: [ConfigService],
    }),
    
    AuthModule,
    UsersModule,
    UserAccessTokensModule,
    PasswordResetPinModule,
    RolesModule,
    RolesMappingModule,
    MailModule,
    FilesModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
