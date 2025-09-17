import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsService } from './alert.service';
import { AlertsController } from './alert.controller';
import { Alert } from './alert.entity';
import { User } from '../users/users.entity';
import { CaseFile } from '../case-file/case-file.entity';

@Module({
  imports: [TypeOrmModule.forFeature([
    Alert,
    CaseFile, 
    User,
  ])],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService]
})
export class AlertsModule {}