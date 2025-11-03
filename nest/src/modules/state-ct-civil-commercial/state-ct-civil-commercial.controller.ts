import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { StateCtCivilCommercialsService } from './state-ct-civil-commercial.service';
import { StateCtCivilCommercial } from './state-ct-civil-commercial.entity';

@Controller('cd-state-civil-commercials')
export class StateCtCivilCommercialsController {
  constructor(private readonly StateCtCivilCommercialsService: StateCtCivilCommercialsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<StateCtCivilCommercial>): Promise<StateCtCivilCommercial> {
    return this.StateCtCivilCommercialsService.create(data);
  }

  @Get()
  findAll(): Promise<StateCtCivilCommercial[]> {
    return this.StateCtCivilCommercialsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<StateCtCivilCommercial> {
    return this.StateCtCivilCommercialsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<StateCtCivilCommercial>): Promise<StateCtCivilCommercial> {
    return this.StateCtCivilCommercialsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.StateCtCivilCommercialsService.remove(+id);
  }
}