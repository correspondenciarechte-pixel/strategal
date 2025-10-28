import { Controller, Post, Get, UseInterceptors, UploadedFile, Param, ParseIntPipe } from '@nestjs/common';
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

  @Get('casefile/:caseFileId/versions/:fileName')
  async getFileVersions(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Param('fileName') fileName: string
  ) {
    return this.filesService.GetFileVersions(caseFileId, fileName);
  }

  @Get(':id')
  async getFileById(@Param('id', ParseIntPipe) id: number) {
    const file = await this.filesService.findById(id);
    return file;
  }
}



