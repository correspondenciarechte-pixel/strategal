import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { AuthoritiesService } from './authority.service';
import { Authority } from './authority.entity';

@Controller('Authorities')
export class AuthoritiesController {
  constructor(private readonly authoritiesService: AuthoritiesService) {}

  @Get('GetAllAuthoritiesBySubjectId/:subjectId')
  GetAllBySubjectId(@Param('subjectId') subjectId: number): Promise<Authority[]> {
      return this.authoritiesService.GetBySubjectIds(subjectId);
  }

}