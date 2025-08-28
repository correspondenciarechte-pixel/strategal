import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JudicialCtsService } from './judicial-ct.service';
import { JudicialCtsController } from './judicial-ct.controller';
import { JudicialCt } from './judicial-ct.entity';

@Module({
  imports: [TypeOrmModule.forFeature([JudicialCt])],
  controllers: [JudicialCtsController],
  providers: [JudicialCtsService],
  exports: [JudicialCtsService]
})
export class JudicialCtsModule {}