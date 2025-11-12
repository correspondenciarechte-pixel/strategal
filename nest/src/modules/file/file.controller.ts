import { Controller, Post, Get, UseInterceptors, UploadedFile, Param, ParseIntPipe, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilesService } from './file.service';

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('Upload')
  @UseInterceptors(FileInterceptor('file', FilesService.GetMulterConfigStatic()))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    return this.filesService.UploadFile(file);
  }

  @Get(':id')
  async getFileById(@Param('id', ParseIntPipe) id: number) {
    const file = await this.filesService.findById(id);
    return file;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.filesService.HardDeleteFile(id);
    return { success: true, message: 'Archivo eliminado permanentemente' };
  }
}



