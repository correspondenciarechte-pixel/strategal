import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotarialActsService } from './notarial-act.service';
import { NotarialActsController } from './notarial-act.controller';
import { NotarialAct } from './notarial-act.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NotarialAct])],
  controllers: [NotarialActsController],
  providers: [NotarialActsService],
  exports: [NotarialActsService]
})
export class NotarialActsModule {}