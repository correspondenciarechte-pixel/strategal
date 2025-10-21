import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query, ParseIntPipe } from '@nestjs/common';
import { AuthoritiesService } from './authority.service';
import { Authority } from './authority.entity';

@Controller('Authorities')
export class AuthoritiesController {
  constructor(private readonly authoritiesService: AuthoritiesService) {}

  @Get(':id')
  GetById(@Param('id', ParseIntPipe) id: number): Promise<Authority> {
    return this.authoritiesService.FindOneById(id);
  }

  @Get('GetAllAuthoritiesBySubjectId/:subjectId')
  GetAllBySubjectId(@Param('subjectId') subjectId: number): Promise<Authority[]> {
      return this.authoritiesService.GetBySubjectIds(subjectId);
  }

  @Get('by-subject/:subjectId')
  findBySubject(@Param('subjectId') subjectId: string) {
    return this.authoritiesService.findBySubject(+subjectId);
  }

}