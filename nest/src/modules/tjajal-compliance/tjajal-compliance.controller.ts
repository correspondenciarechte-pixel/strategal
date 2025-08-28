import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { TjajalCompliancesService } from './tjajal-compliance.service';
import { TjajalCompliance } from './tjajal-compliance.entity';

@Controller('tjajal-compliances')
export class TjajalCompliancesController {
  constructor(private readonly tjajalCompliancesService: TjajalCompliancesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<TjajalCompliance>): Promise<TjajalCompliance> {
    return this.tjajalCompliancesService.create(data);
  }

  @Get()
  findAll(): Promise<TjajalCompliance[]> {
    return this.tjajalCompliancesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<TjajalCompliance> {
    return this.tjajalCompliancesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<TjajalCompliance>): Promise<TjajalCompliance> {
    return this.tjajalCompliancesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.tjajalCompliancesService.remove(+id);
  }
}