import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { CaseFileStagesService } from './case-file-stage.service';
import { CaseFileStage } from './case-file-stage.entity';

@Controller('case-file-stages')
export class CaseFileStagesController {
  constructor(private readonly caseFileStagesService: CaseFileStagesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<CaseFileStage>): Promise<CaseFileStage> {
    return this.caseFileStagesService.create(data);
  }

  @Get()
  findAll(): Promise<CaseFileStage[]> {
    return this.caseFileStagesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<CaseFileStage> {
    return this.caseFileStagesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<CaseFileStage>): Promise<CaseFileStage> {
    return this.caseFileStagesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.caseFileStagesService.remove(+id);
  }
}