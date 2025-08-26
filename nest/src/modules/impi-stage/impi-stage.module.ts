import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImpiStagesService } from './impi-stage.service';
import { ImpiStagesController } from './impi-stage.controller';
import { ImpiStage } from './impi-stage.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ImpiStage])],
  controllers: [ImpiStagesController],
  providers: [ImpiStagesService],
  exports: [ImpiStagesService]
})
export class ImpiStagesModule {}