import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { CorporateControlsService } from './corporate-control.service';
import { CorporateControl } from './corporate-control.entity';

@Controller('corporate-controls')
export class CorporateControlsController {
  constructor(private readonly corporateControlsService: CorporateControlsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<CorporateControl>): Promise<CorporateControl> {
    return this.corporateControlsService.create(data);
  }

  @Get()
  findAll(): Promise<CorporateControl[]> {
    return this.corporateControlsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<CorporateControl> {
    return this.corporateControlsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<CorporateControl>): Promise<CorporateControl> {
    return this.corporateControlsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.corporateControlsService.remove(+id);
  }
}