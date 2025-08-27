import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ImpiStagesService } from './impi-stage.service';
import { ImpiStage } from './impi-stage.entity';

@Controller('impi-stages')
export class ImpiStagesController {
  constructor(private readonly impiStagesService: ImpiStagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<ImpiStage>): Promise<ImpiStage> {
    return this.impiStagesService.create(data);
  }

  @Get()
  findAll(): Promise<ImpiStage[]> {
    return this.impiStagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ImpiStage> {
    return this.impiStagesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<ImpiStage>): Promise<ImpiStage> {
    return this.impiStagesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.impiStagesService.remove(+id);
  }
}