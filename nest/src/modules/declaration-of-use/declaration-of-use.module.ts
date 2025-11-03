import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeclarationOfUsesService } from './declaration-of-use.service';
import { DeclarationOfUsesController } from './declaration-of-use.controller';
import { DeclarationOfUse } from './declaration-of-use.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DeclarationOfUse])],
  controllers: [DeclarationOfUsesController],
  providers: [DeclarationOfUsesService],
  exports: [DeclarationOfUsesService]
})
export class DeclarationOfUsesModule {}