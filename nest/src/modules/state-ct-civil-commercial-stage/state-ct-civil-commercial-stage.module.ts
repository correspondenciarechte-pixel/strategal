import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StateCtCivilCommercialStagesService } from './state-ct-civil-commercial-stage.service';
import { StateCtCivilCommercialStagesController } from './state-ct-civil-commercial-stage.controller';
import { StateCtCivilCommercialStage } from './state-ct-civil-commercial-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StateCtCivilCommercialStage])],
  controllers: [StateCtCivilCommercialStagesController],
  providers: [StateCtCivilCommercialStagesService],
  exports: [StateCtCivilCommercialStagesService]
})
export class StateCtCivilCommercialStagesModule {}