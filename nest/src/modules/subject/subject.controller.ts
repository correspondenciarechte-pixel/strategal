import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { SubjectService } from './subject.service';
import { Subject } from './subject.entity';

@Controller('subjects')
export class SubjectController {
  constructor(private readonly subjectService: SubjectService) {}


  @Get('GetAllSubjects')
  GetAll(): Promise<Subject[]> {
    return this.subjectService.GetAll();
  }

}
