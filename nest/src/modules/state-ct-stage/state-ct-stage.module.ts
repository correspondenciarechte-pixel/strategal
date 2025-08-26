import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StateCtStagesService } from './state-ct-stage.service';
import { StateCtStagesController } from './state-ct-stage.controller';
import { StateCtStage } from './state-ct-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StateCtStage])],
  controllers: [StateCtStagesController],
  providers: [StateCtStagesService],
  exports: [StateCtStagesService]
})
export class StateCtStagesModule {}