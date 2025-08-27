import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TjajalCompliancesService } from './tjajal-compliance.service';
import { TjajalCompliancesController } from './tjajal-compliance.controller';
import { TjajalCompliance } from './tjajal-compliance.entity';
import { AuthorityCompliance } from '../authority-compliance/authority-compliance.entity';
import { PntRequest } from '../pnt-request/pnt-request.entity';
import { TjajalPromotion } from '../tjajal-promotion/tjajal-promotion.entity';
import { Setj } from '../setj/setj.entity';
import { AmparoCompliance } from '../amparo-compliance/amparo-compliance.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TjajalCompliance,
      AuthorityCompliance,
      PntRequest,
      TjajalPromotion,
      Setj,
      AmparoCompliance,
    ]),
  ],
  controllers: [TjajalCompliancesController],
  providers: [TjajalCompliancesService],
  exports: [TjajalCompliancesService],
})
export class TjajalCompliancesModule {}