import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthorityCompliancesService } from './authority-compliance.service';
import { AuthorityCompliancesController } from './authority-compliance.controller';
import { AuthorityCompliance } from './authority-compliance.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AuthorityCompliance])],
  controllers: [AuthorityCompliancesController],
  providers: [AuthorityCompliancesService],
  exports: [AuthorityCompliancesService]
})
export class AuthorityCompliancesModule {}