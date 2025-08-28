import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LegalTermsService } from './legal-term.service';
import { LegalTermsController } from './legal-term.controller';
import { LegalTerm } from './legal-term.entity';
import { CaseFile } from '../case-file/case-file.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LegalTerm, CaseFile])],
  controllers: [LegalTermsController],
  providers: [LegalTermsService],
  exports: [LegalTermsService]
})
export class LegalTermsModule {}