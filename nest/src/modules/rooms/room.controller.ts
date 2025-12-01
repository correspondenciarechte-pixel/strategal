import { Controller, Get, Post, Patch, Delete, Param, Body, ParseIntPipe } from '@nestjs/common';
import { RoomService } from './room.service';
import { Room } from './room.entity'; 
import { Subject } from '../subject/subject.entity'; 
@Controller('rooms')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}


  @Get()
  async FindAll() {
    return await this.roomService.FindAll();
  }

  @Get('subject/:subjectId/stats')
  async FindBySubjectWithStats(@Param('subjectId', ParseIntPipe) subjectId: number) {
    return await this.roomService.FindBySubjectWithCaseCount(subjectId);
  }

  @Get('subject/:subjectId')
  async FindBySubject(@Param('subjectId', ParseIntPipe) subjectId: number) {
    return await this.roomService.FindBySubject(subjectId);
  }

  @Post()
  async Create(@Body() body: { roomName: string; roomNumber: number; subjectId: number }) {
    return await this.roomService.Create(body.roomName, body.roomNumber, body.subjectId);
  }

  @Patch(':id')
  async Update(@Param('id', ParseIntPipe) id: number, @Body() body: Partial<Room>) {
    return await this.roomService.Update(id, body);
  }

  @Delete(':id')
  async SoftDelete(@Param('id', ParseIntPipe) id: number) {
    return await this.roomService.SoftDelete(id);
  }
}