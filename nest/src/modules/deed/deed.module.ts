import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeedsService } from './deed.service';
import { DeedsController } from './deed.controller';
import { Deed } from './deed.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Deed])],
  controllers: [DeedsController],
  providers: [DeedsService],
  exports: [DeedsService]
})
export class DeedsModule {}