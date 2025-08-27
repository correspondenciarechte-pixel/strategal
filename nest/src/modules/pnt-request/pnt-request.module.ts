import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PntRequestsService } from './pnt-request.service';
import { PntRequestsController } from './pnt-request.controller';
import { PntRequest } from './pnt-request.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PntRequest])],
  controllers: [PntRequestsController],
  providers: [PntRequestsService],
  exports: [PntRequestsService]
})
export class PntRequestsModule {}