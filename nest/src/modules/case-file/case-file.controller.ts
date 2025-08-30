import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, ParseIntPipe } from '@nestjs/common';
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
  // Se utilizo el ParseIntPipe para asegurar que el id es un número
  findOne(@Param('id', ParseIntPipe) id: number): Promise<CaseFile> {
    return this.caseFilesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() data: Partial<CaseFile>): Promise<CaseFile> {
    return this.caseFilesService.update(id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.caseFilesService.remove(id);
  }

  @Patch(':id/assign')
  assignCaseFile(
    @Param('id', ParseIntPipe) id: number,
    @Body('assigneeId', ParseIntPipe) assigneeId: number,
    // El assignerId deberia venir del token de autenticacion?
    @Body('assignerId', ParseIntPipe) assignerId: number,
  ): Promise<CaseFile> {
    return this.caseFilesService.assignCaseFile(id, assignerId, assigneeId);
  }
}