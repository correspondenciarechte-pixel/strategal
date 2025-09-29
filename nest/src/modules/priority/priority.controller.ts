import { Controller, Get, Post, Body, Patch, Param, Delete, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PriorityService } from './priority.service';
import { Priority } from './priority.entity';

@ApiTags('priorities')
@Controller('priorities')
export class PriorityController {
  constructor(private readonly priorityService: PriorityService) {}

  @Get()
  @ApiOperation({ summary: 'Get all active priorities' })
  @ApiResponse({ status: 200, description: 'Priorities retrieved successfully', type: [Priority] })
  async findAll(): Promise<Priority[]> {
    return this.priorityService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get priority by ID' })
  @ApiResponse({ status: 200, description: 'Priority retrieved successfully', type: Priority })
  async findOne(@Param('id') id: string): Promise<Priority> {
    return this.priorityService.findOne(+id);
  }
}
