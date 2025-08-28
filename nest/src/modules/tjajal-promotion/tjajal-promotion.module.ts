import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TjajalPromotionsService } from './tjajal-promotion.service';
import { TjajalPromotionsController } from './tjajal-promotion.controller';
import { TjajalPromotion } from './tjajal-promotion.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TjajalPromotion])],
  controllers: [TjajalPromotionsController],
  providers: [TjajalPromotionsService],
  exports: [TjajalPromotionsService]
})
export class TjajalPromotionsModule {}