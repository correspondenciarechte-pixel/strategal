import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImpiTrackingTable } from './entities/impi-tracking-table.entity';
import { ImpiTrackingHeader } from './entities/impi-tracking-header.entity';
import { ImpiTrackingTablesService } from './impi-tracking-table.service';
import { ImpiTrackingTablesController } from './impi-tracking-table.controller';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ImpiTrackingTable, ImpiTrackingHeader]),
    UserAccessTokensModule,
  ],
  controllers: [ImpiTrackingTablesController],
  providers: [ImpiTrackingTablesService],
  exports: [ImpiTrackingTablesService],
})
export class ImpiTrackingTablesModule {}

