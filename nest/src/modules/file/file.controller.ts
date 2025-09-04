import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Req  } from '@nestjs/common';
import { FilesService } from './file.service';
import { File } from './file.entity';

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<File>): Promise<File> {
    return this.filesService.create(data);
  }

  @Get()
  findAll(): Promise<File[]> {
    return this.filesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<File> {
    return this.filesService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<File>): Promise<File> {
    return this.filesService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.filesService.remove(+id);
  }

}

