import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { StateCtStagesService } from './state-ct-stage.service';
import { StateCtStage } from './state-ct-stage.entity';

@Controller('cd-state-stages')
export class StateCtStagesController {
  constructor(private readonly stagesService: StateCtStagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<StateCtStage>): Promise<StateCtStage> {
    return this.stagesService.create(data);
  }

  @Get()
  findAll(): Promise<StateCtStage[]> {
    return this.stagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<StateCtStage> {
    return this.stagesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<StateCtStage>): Promise<StateCtStage> {
    return this.stagesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.stagesService.remove(+id);
  }
}