import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StateCtCivilCommercialsService } from './state-ct-civil-commercial.service';
import { StateCtCivilCommercialsController } from './state-ct-civil-commercial.controller';
import { StateCtCivilCommercial } from './state-ct-civil-commercial.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StateCtCivilCommercial])],
  controllers: [StateCtCivilCommercialsController],
  providers: [StateCtCivilCommercialsService],
  exports: [StateCtCivilCommercialsService]
})
export class StateCtCivilCommercialsModule {}