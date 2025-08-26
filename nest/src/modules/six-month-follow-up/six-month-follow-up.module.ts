import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SixMonthFollowUpsService } from './six-month-follow-up.service';
import { SixMonthFollowUpsController } from './six-month-follow-up.controller';
import { SixMonthFollowUp } from './six-month-follow-up.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SixMonthFollowUp])],
  controllers: [SixMonthFollowUpsController],
  providers: [SixMonthFollowUpsService],
  exports: [SixMonthFollowUpsService]
})
export class SixMonthFollowUpsModule {}