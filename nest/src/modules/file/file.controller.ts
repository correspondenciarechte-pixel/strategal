import { Controller, Post, UseInterceptors, UploadedFile } from '@nestjs/common';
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
}



