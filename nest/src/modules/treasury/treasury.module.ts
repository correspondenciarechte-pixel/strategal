import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TreasuryService } from './treasury.service';
import { TreasuryController } from './treasury.controller';
import { Treasury } from './treasury.entity';
import { Task } from '../task/task.entity';
import { User } from '../users/users.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Treasury, User, Task])],
  controllers: [TreasuryController],
  providers: [TreasuryService],
  exports: [TreasuryService]
})
export class TreasuryModule {}