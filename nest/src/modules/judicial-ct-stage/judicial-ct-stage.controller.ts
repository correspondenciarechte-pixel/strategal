import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { JudicialCtStagesService } from './judicial-ct-stage.service';
import { JudicialCtStage } from './judicial-ct-stage.entity';

@Controller('judicial-ct-stages')
export class JudicialCtStagesController {
  constructor(private readonly stagesService: JudicialCtStagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<JudicialCtStage>): Promise<JudicialCtStage> {
    return this.stagesService.create(data);
  }

  @Get()
  findAll(): Promise<JudicialCtStage[]> {
    return this.stagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<JudicialCtStage> {
    return this.stagesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<JudicialCtStage>): Promise<JudicialCtStage> {
    return this.stagesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.stagesService.remove(+id);
  }
}