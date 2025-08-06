import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { User } from '../users/users.entity';
import { RolesMappingModule } from '../roles-mapping/roles-mapping.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    RolesMappingModule,
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}