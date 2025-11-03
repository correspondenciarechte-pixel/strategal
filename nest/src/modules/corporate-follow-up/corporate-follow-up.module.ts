import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CorporateFollowUpsService } from './corporate-follow-up.service';
import { CorporateFollowUpsController } from './corporate-follow-up.controller';
import { CorporateFollowUp } from './corporate-follow-up.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CorporateFollowUp])],
  controllers: [CorporateFollowUpsController],
  providers: [CorporateFollowUpsService],
  exports: [CorporateFollowUpsService]
})
export class CorporateFollowUpsModule {}