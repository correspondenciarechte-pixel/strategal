import { Injectable, NotFoundException, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { diskStorage } from 'multer';
import { File } from './file.entity';
import { User } from '../users/users.entity';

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

  async findAll(): Promise<File[]> {
    return this.filesRepository.find({ relations: ['document'] });
  }

  async findOne(id: number): Promise<File> {
    const file = await this.filesRepository.findOne({ where: { id }, relations: ['document'] });
    if (!file) {
      throw new NotFoundException(`File with ID ${id} not found`);
    }
    return file;
  }

  async uploadFile(file: Express.Multer.File): Promise<{ message: string; file: File }> {
    if (!file) {
      throw new HttpException('No se ha subido ningún archivo', HttpStatus.BAD_REQUEST);
    }

    const fileData: Partial<File> = {
      name: file.filename,
      mime: file.mimetype,
      url: file.path,
      weightBytes: file.size,
    };

    const newFile = await this.create(fileData);

    return {
      message: 'Archivo subido con éxito',
      file: newFile,
    };
  }

  validateFile(file: Express.Multer.File): boolean {
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif|pdf)$/)) {
      throw new HttpException('Solo se permiten archivos de imagen y PDF!', HttpStatus.BAD_REQUEST);
    }
    return true;
  }

  generateFileName(originalName: string): string {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExtension = originalName.split('.').pop();
    return `file-${uniqueSuffix}.${fileExtension}`;
  }

  getMulterConfig() {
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

  validateFileType(originalName: string): boolean {
    return originalName.match(/\.(jpg|jpeg|png|gif|pdf)$/) !== null;
  }

  getMaxFileSize(): number {
    return 1024 * 1024 * 5; // 5MB
  }

  getUploadDestination(): string {
    return './uploads';
  }

  static getMulterConfigStatic() {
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