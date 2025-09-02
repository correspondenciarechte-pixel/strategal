import { Controller, Post, UseInterceptors, UploadedFile, HttpException, HttpStatus } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { ApiConsumes, ApiBody } from '@nestjs/swagger';

@Controller('files')
export class FilesController {
  @Post('Upload')
  @ApiConsumes('multipart/form-data') 
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })

  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads', // Directorio donde se guardarán los archivos
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const fileExtension = file.originalname.split('.').pop();
        cb(null, `${file.fieldname}-${uniqueSuffix}.${fileExtension}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      // Opcional: Validación de tipo de archivo
      if (!file.originalname.match(/\.(jpg|jpeg|png|gif|pdf)$/)) {
        return cb(new HttpException('Solo se permiten archivos de imagen y PDF!', HttpStatus.BAD_REQUEST), false);
      }
      cb(null, true);
    },
    limits: {
      fileSize: 1024 * 1024 * 5, // Límite de 5 MB
    },
  }))
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    return {
      message: 'Archivo subido con éxito',
      filename: file.filename,
    };
  }
}