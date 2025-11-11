import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImpiTrackingCaseFileController } from './impi-tracking-case-file.controller';
import { ImpiTrackingCaseFileService } from './impi-tracking-case-file.service';
import { ImpiTrackingCaseFile } from './entities/impi-tracking-case-file.entity';
import { ImpiStatus } from './entities/impi-status.entity';
import { ImpiTrackingTable } from '../impi-tracking-tables/entities/impi-tracking-table.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImpiTrackingCaseFile, ImpiStatus, ImpiTrackingTable]),
    UserAccessTokensModule,
  ],
  controllers: [ImpiTrackingCaseFileController],
  providers: [ImpiTrackingCaseFileService],
  exports: [ImpiTrackingCaseFileService],
})
export class ImpiTrackingCaseFileModule {}

