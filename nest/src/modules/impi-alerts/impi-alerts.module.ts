import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImpiAlertsService } from './impi-alerts.service';
import { ImpiAlertsController } from './impi-alerts.controller';
import { ImpiAlert } from './impi-alerts.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ImpiAlert])],
  controllers: [ImpiAlertsController],
  providers: [ImpiAlertsService],
  exports: [ImpiAlertsService]
})
export class ImpiAlertsModule {}