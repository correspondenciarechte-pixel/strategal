import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ImpiCaseFilesService } from './impi-case-file.service';
import { ImpiCaseFile } from './impi-case-file.entity';

@Controller('impi-case-files')
export class ImpiCaseFilesController {
  constructor(private readonly impiCaseFilesService: ImpiCaseFilesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<ImpiCaseFile>): Promise<ImpiCaseFile> {
    return this.impiCaseFilesService.create(data);
  }

  @Get()
  findAll(): Promise<ImpiCaseFile[]> {
    return this.impiCaseFilesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ImpiCaseFile> {
    return this.impiCaseFilesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<ImpiCaseFile>): Promise<ImpiCaseFile> {
    return this.impiCaseFilesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.impiCaseFilesService.remove(+id);
  }
}