import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImpiCaseFilesService } from './impi-case-file.service';
import { ImpiCaseFilesController } from './impi-case-file.controller';
import { ImpiCaseFile } from './impi-case-file.entity';
import { ImpiStage } from '../impi-stage/impi-stage.entity';
import { ImpiTicket } from '../impi-ticket/impi-ticket.entity';
import { ImpiAlert } from '../impi-alerts/impi-alerts.entity';
import { DeclarationOfUse } from '../declaration-of-use/declaration-of-use.entity';
import { BrandRenewal } from '../brand-renewal/brand-renewal.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ImpiCaseFile,
      ImpiStage,
      ImpiTicket,
      ImpiAlert,
      DeclarationOfUse,
      BrandRenewal,
    ]),
  ],
  controllers: [ImpiCaseFilesController],
  providers: [ImpiCaseFilesService],
  exports: [ImpiCaseFilesService],
})
export class ImpiCaseFilesModule {}