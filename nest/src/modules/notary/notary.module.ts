import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotariesService } from './notary.service';
import { NotariesController } from './notary.controller';
import { Notary } from './notary.entity';
import { NotarialTerm } from '../notarial-term/notarial-term.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Notary, NotarialTerm])],
  controllers: [NotariesController],
  providers: [NotariesService],
  exports: [NotariesService]
})
export class NotariesModule {}