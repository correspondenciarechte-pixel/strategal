import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModuleRulesService } from './module-rule.service';
import { ModuleRulesController } from './module.controller';
import { ModuleRule } from './module-rule.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ModuleRule])],
  controllers: [ModuleRulesController],
  providers: [ModuleRulesService],
  exports: [ModuleRulesService]
})
export class ModuleRulesModule {}