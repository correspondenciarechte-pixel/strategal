import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotarialTermsService } from './notarial-term.service';
import { NotarialTermsController } from './notarial-term.controller';
import { NotarialTerm } from './notarial-term.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NotarialTerm])],
  controllers: [NotarialTermsController],
  providers: [NotarialTermsService],
  exports: [NotarialTermsService]
})
export class NotarialTermsModule {}