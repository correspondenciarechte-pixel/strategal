import { Injectable, NotFoundException, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { diskStorage } from 'multer';
import { File } from './file.entity';
import { User } from '../users/users.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(File)
    private filesRepository: Repository<File>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(data: Partial<File>): Promise<File> {
    const newFile = this.filesRepository.create(data);
    return this.filesRepository.save(newFile);
  }

  private EnsureCaseFolderExists(caseNumber: string): string {
    const caseFolder = path.join('./uploads', caseNumber);
    if (!fs.existsSync(caseFolder)) {
      fs.mkdirSync(caseFolder, { recursive: true });
    }
    return caseFolder;
  }

  async UploadFile(file: Express.Multer.File, caseNumber?: string): Promise<{ message: string; file: File }> {
    if (!file) {
      throw new HttpException('No se ha subido ningún archivo', HttpStatus.BAD_REQUEST);
    }

    let filePath = file.path || `./uploads/${file.filename}`;
    
    if (caseNumber) {
      const caseFolder = this.EnsureCaseFolderExists(caseNumber);
      const fileName = path.basename(filePath);
      const newFilePath = path.join(caseFolder, fileName);
      
      fs.renameSync(filePath, newFilePath);
      filePath = newFilePath;
    }

    const fileData: Partial<File> = {
      name: file.originalname || 'archivo_sin_nombre',
      mime: file.mimetype,
      url: filePath,
      weightBytes: file.size,
    };

    const newFile = await this.create(fileData);

    return {
      message: 'Archivo subido con éxito',
      file: newFile,
    };
  }

  static GetMulterConfigStatic() {
    return {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const fileExtension = file.originalname.split('.').pop();
          cb(null, `${file.fieldname}-${uniqueSuffix}.${fileExtension}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.originalname.match(/\.(jpg|jpeg|png|gif|pdf)$/)) {
          return cb(new HttpException('Solo se permiten archivos de imagen y PDF!', HttpStatus.BAD_REQUEST), false);
        }
        cb(null, true);
      },
      limits: {
        fileSize: 1024 * 1024 * 5, // 5MB
      },
    };
  }
}