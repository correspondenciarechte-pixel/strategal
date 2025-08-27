import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CorporateControlsService } from './corporate-control.service';
import { CorporateControlsController } from './corporate-control.controller';
import { CorporateControl } from './corporate-control.entity';
import { CorporatePayment} from '../corporate-payment/corporate-payment.entity';
import { Deed } from '../deed/deed.entity';
import { CorporateFollowUp } from '../corporate-follow-up/corporate-follow-up.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CorporateControl, CorporatePayment, Deed, CorporateFollowUp])],
  controllers: [CorporateControlsController],
  providers: [CorporateControlsService],
  exports: [CorporateControlsService],
})
export class CorporateControlsModule {}