import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationsService } from './communication.service';
import { CommunicationsController } from './communication.controller';
import { Communication } from './communication.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Communication])],
  controllers: [CommunicationsController],
  providers: [CommunicationsService],
  exports: [CommunicationsService]
})
export class CommunicationsModule {}