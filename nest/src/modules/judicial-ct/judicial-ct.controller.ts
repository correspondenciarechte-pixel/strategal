import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { JudicialCtsService } from './judicial-ct.service';
import { JudicialCt } from './judicial-ct.entity';

@Controller('cd-judicials')
export class JudicialCtsController {
  constructor(private readonly JudicialCtsService: JudicialCtsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<JudicialCt>): Promise<JudicialCt> {
    return this.JudicialCtsService.create(data);
  }

  @Get()
  findAll(): Promise<JudicialCt[]> {
    return this.JudicialCtsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<JudicialCt> {
    return this.JudicialCtsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<JudicialCt>): Promise<JudicialCt> {
    return this.JudicialCtsService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.JudicialCtsService.remove(+id);
  }
}