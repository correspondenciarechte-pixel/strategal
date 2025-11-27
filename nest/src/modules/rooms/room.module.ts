import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from './room.entity';
import { RoomService } from './room.service';
import { RoomController } from './room.controller';
import { Subject } from '../subject/subject.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Room, Subject])],
  providers: [RoomService],
  controllers: [RoomController],
  exports: [RoomService, TypeOrmModule],
})
export class RoomModule {}