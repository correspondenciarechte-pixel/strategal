import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AmparoCompliancesService } from './amparo-compliance.service';
import { AmparoCompliancesController } from './amparo-compliance.controller';
import { AmparoCompliance } from './amparo-compliance.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AmparoCompliance])],
  controllers: [AmparoCompliancesController],
  providers: [AmparoCompliancesService],
  exports: [AmparoCompliancesService]
})
export class AmparoCompliancesModule {}