import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { SubjectService } from './subject.service';
import { Subject } from './subject.entity';

@Controller('Subjects')
export class SubjectController {
  constructor(private readonly subjectService: SubjectService) {}

  @Get('GetAllSubjects')
  GetAllSubjects(): Promise<Subject[]> {
    return this.subjectService.GetAll();
  }

  @Get('GetVisibleSubjects')
  GetVisibleSubjects(): Promise<Subject[]> {
    return this.subjectService.GetSubjectsWithConfiguredHeaders();
  }

}
