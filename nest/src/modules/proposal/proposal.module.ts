import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProposalsService } from './proposal.service';
import { ProposalsController } from './proposal.controller';
import { Proposal } from './proposal.entity';
import { Requirement } from '../requirement/requirement.entity';
@Module({
  imports: [TypeOrmModule.forFeature([Proposal, Requirement])],
  controllers: [ProposalsController],
  providers: [ProposalsService],
  exports: [ProposalsService]
})
export class ProposalsModule {}