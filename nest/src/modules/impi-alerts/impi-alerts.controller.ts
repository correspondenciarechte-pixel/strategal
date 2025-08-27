import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ImpiAlertsService } from './impi-alerts.service';
import { ImpiAlert } from '../impi-alerts/impi-alerts.entity';

@Controller('impi-alerts')
export class ImpiAlertsController {
  constructor(private readonly impiAlertsService: ImpiAlertsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<ImpiAlert>): Promise<ImpiAlert> {
    return this.impiAlertsService.create(data);
  }

  @Get()
  findAll(): Promise<ImpiAlert[]> {
    return this.impiAlertsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ImpiAlert> {
    return this.impiAlertsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<ImpiAlert>): Promise<ImpiAlert> {
    return this.impiAlertsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.impiAlertsService.remove(+id);
  }
}