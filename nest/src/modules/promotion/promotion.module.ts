import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PromotionsService } from './promotion.service';
import { PromotionsController } from './promotion.controller';
import { Promotion } from './promotion.entity';
import { Document } from '../document/document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Promotion, Document])],
  controllers: [PromotionsController],
  providers: [PromotionsService],
  exports: [PromotionsService]
})
export class PromotionsModule {}