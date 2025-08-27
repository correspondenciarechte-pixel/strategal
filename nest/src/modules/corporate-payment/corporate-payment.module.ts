import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CorporatePaymentsService } from './corporate-payment.service';
import { CorporatePaymentsController } from './corporate-payment.controller';
import { CorporatePayment } from './corporate-payment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CorporatePayment])],
  controllers: [CorporatePaymentsController],
  providers: [CorporatePaymentsService],
  exports: [CorporatePaymentsService]
})
export class CorporatePaymentsModule {}