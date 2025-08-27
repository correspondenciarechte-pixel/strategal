import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SetjService } from './setj.service';
import { SetjController } from './setj.controller';
import { Setj } from './setj.entity';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Setj, TjajalCompliance])],
  controllers: [SetjController],
  providers: [SetjService],
  exports: [SetjService]
})
export class SetjModule {}