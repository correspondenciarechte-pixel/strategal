import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { CaseFilesService } from './case-file.service';
import { CaseFile } from './case-file.entity';

@Controller('case-files')
export class CaseFilesController {
  constructor(private readonly caseFilesService: CaseFilesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<CaseFile>): Promise<CaseFile> {
    return this.caseFilesService.create(data);
  }

  @Get()
  findAll(): Promise<CaseFile[]> {
    return this.caseFilesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<CaseFile> {
    return this.caseFilesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<CaseFile>): Promise<CaseFile> {
    return this.caseFilesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.caseFilesService.remove(+id);
  }
}