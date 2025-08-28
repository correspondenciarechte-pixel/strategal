import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { StateCtFamilyLawsuitsService } from './state-ct-family-lawsuit.service';
import { StateCtFamilyLawsuit } from './state-ct-family-lawsuit.entity';

@Controller('cd-state-family-lawsuits')
export class StateCtFamilyLawsuitsController {
  constructor(private readonly StateCtFamilyLawsuitsService: StateCtFamilyLawsuitsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<StateCtFamilyLawsuit>): Promise<StateCtFamilyLawsuit> {
    return this.StateCtFamilyLawsuitsService.create(data);
  }

  @Get()
  findAll(): Promise<StateCtFamilyLawsuit[]> {
    return this.StateCtFamilyLawsuitsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<StateCtFamilyLawsuit> {
    return this.StateCtFamilyLawsuitsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<StateCtFamilyLawsuit>): Promise<StateCtFamilyLawsuit> {
    return this.StateCtFamilyLawsuitsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.StateCtFamilyLawsuitsService.remove(+id);
  }
}