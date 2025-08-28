import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JudicialCtStagesService } from './judicial-ct-stage.service';
import { JudicialCtStagesController } from './judicial-ct-stage.controller';
import { JudicialCtStage } from './judicial-ct-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([JudicialCtStage])],
  controllers: [JudicialCtStagesController],
  providers: [JudicialCtStagesService],
  exports: [JudicialCtStagesService]
})
export class JudicialCtStagesModule {}