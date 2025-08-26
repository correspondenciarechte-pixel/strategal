import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StateCtFamilyLawsuitsService } from './state-ct-family-lawsuit.service';
import { StateCtFamilyLawsuitsController } from './state-ct-family-lawsuit.controller';
import { StateCtFamilyLawsuit } from './state-ct-family-lawsuit.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StateCtFamilyLawsuit])],
  controllers: [StateCtFamilyLawsuitsController],
  providers: [StateCtFamilyLawsuitsService],
  exports: [StateCtFamilyLawsuitsService]
})
export class StateCtFamilyLawsuitsModule {}