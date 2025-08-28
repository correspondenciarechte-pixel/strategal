import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { RequirementsService } from './requirement.service';
import { Requirement } from './requirement.entity';

@Controller('requirements')
export class RequirementsController {
  constructor(private readonly requirementsService: RequirementsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Requirement>): Promise<Requirement> {
    return this.requirementsService.create(data);
  }

  @Get()
  findAll(): Promise<Requirement[]> {
    return this.requirementsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Requirement> {
    return this.requirementsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Requirement>): Promise<Requirement> {
    return this.requirementsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.requirementsService.remove(+id);
  }
}