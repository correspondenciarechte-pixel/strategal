import { Controller, Get, Post, Body, Patch, Param, Delete, Put } from '@nestjs/common';
import { PriorityService } from './priority.service';
import { Priority } from './priority.entity';

@Controller('priorities')
export class PriorityController {
  constructor(private readonly priorityService: PriorityService) {}

}
