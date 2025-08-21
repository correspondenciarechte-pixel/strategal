import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CdStateCivilCommercialStagesService } from './state-ct-civil-commercial-stage.service';
import { CdStateCivilCommercialStagesController } from './state-ct-civil-commercial-stage.controller';
import { CdStateCivilCommercialStage } from './state-ct-civil-commercial-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CdStateCivilCommercialStage])],
  controllers: [CdStateCivilCommercialStagesController],
  providers: [CdStateCivilCommercialStagesService],
  exports: [CdStateCivilCommercialStagesService]
})
export class CdStateCivilCommercialStagesModule {}