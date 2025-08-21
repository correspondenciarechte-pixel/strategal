import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { StateCtCivilCommercialStagesService } from './state-ct-civil-commercial-stage.service';
import { StateCtCivilCommercialStage } from './state-ct-civil-commercial-stage.entity';

@Controller('cd-state-civil-commercial-stages')
export class StateCtCivilCommercialStagesController {
  constructor(private readonly stagesService: StateCtCivilCommercialStagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<StateCtCivilCommercialStage>): Promise<StateCtCivilCommercialStage> {
    return this.stagesService.create(data);
  }

  @Get()
  findAll(): Promise<StateCtCivilCommercialStage[]> {
    return this.stagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<StateCtCivilCommercialStage> {
    return this.stagesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<StateCtCivilCommercialStage>): Promise<StateCtCivilCommercialStage> {
    return this.stagesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.stagesService.remove(+id);
  }
}