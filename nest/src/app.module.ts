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

@Module({
  imports: [
    // ✅ Configure environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    
    // ✅ Configure TypeORM (temporarily using direct config)
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: '',
      database: 'template',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true,
      logging: true,
    }),
    
    AuthModule,
    UsersModule,
    UserAccessTokensModule,
    PasswordResetPinModule,
    RolesModule,
    RolesMappingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
