import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BrandRenewalsService } from './brand-renewal.service';
import { BrandRenewalsController } from './brand-renewal.controller';
import { BrandRenewal } from './brand-renewal.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BrandRenewal])],
  controllers: [BrandRenewalsController],
  providers: [BrandRenewalsService],
  exports: [BrandRenewalsService]
})
export class BrandRenewalsModule {}