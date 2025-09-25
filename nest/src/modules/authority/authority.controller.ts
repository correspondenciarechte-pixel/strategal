import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthoritiesService } from './authority.service';
import { Authority } from './authority.entity';

@Controller('Authorities')
export class AuthoritiesController {
  constructor(private readonly authoritiesService: AuthoritiesService) {}


  @Get('GetAllAuthorities')
  GetAll(): Promise<Authority[]> {
    return this.authoritiesService.GetAll();
  }

}