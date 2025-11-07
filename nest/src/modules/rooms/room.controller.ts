import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { RoomService } from './room.service';

@Controller('rooms')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}

  @Get()
  async findAll() {
    return await this.roomService.findAll();
  }

  @Get('subject/:subjectId')
  async findBySubject(@Param('subjectId', ParseIntPipe) subjectId: number) {
    return await this.roomService.findBySubject(subjectId);
  }

  @Get('subject/:subjectId/stats')
  async findBySubjectWithStats(@Param('subjectId', ParseIntPipe) subjectId: number) {
    return await this.roomService.findBySubjectWithCaseCount(subjectId);
  }
}