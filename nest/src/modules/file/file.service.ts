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

  async findById(id: number): Promise<File> {
    return this.filesRepository.findOne({ 
      where: { id },
      relations: ['document', 'document.caseFile']
    });
  }

  async GetFileVersions(caseFileId: number, originalFileName: string): Promise<any[]> {
    const files = await this.filesRepository.find({
      relations: ['document', 'uploadedBy'],
      where: {
        document: { caseFile: { id: caseFileId } },
        originalFileName: originalFileName
      },
      order: { version: 'DESC' }
    });

    return files.map(f => ({
      id: f.id,
      name: f.name,
      originalFileName: f.originalFileName,
      version: f.version,
      url: f.url,
      createdAt: f.createdAt,
      uploadedBy: f.uploadedBy ? `${f.uploadedBy.firstName} ${f.uploadedBy.lastName}` : undefined,
    }));
  }
 
  async GetLatestVersionNumber(caseFileId: number, originalFileName: string): Promise<number> {
    const latestFile = await this.filesRepository.findOne({
      relations: ['document'],
      where: {
        document: { caseFile: { id: caseFileId } },
        originalFileName: originalFileName
      },
      order: { version: 'DESC' }
    });
    
    return latestFile ? latestFile.version : 0;
  }

  private EnsureCaseFolderExists(caseNumber: string): string {
    const caseFolder = path.join('./uploads', caseNumber);
    if (!fs.existsSync(caseFolder)) {
      fs.mkdirSync(caseFolder, { recursive: true });
    }
    return caseFolder;
  }

  async UploadFile(file: Express.Multer.File, caseNumber?: string, caseFileId?: number, userId?: number): Promise<{ message: string; file: File }> {
    if (!file) {
      throw new HttpException('No se ha subido ningún archivo', HttpStatus.BAD_REQUEST);
    }

    const originalFileName = file.originalname || 'archivo_sin_nombre';
    let version = 1;

    if (caseFileId) {
      const latestVersion = await this.GetLatestVersionNumber(caseFileId, originalFileName);
      version = latestVersion + 1;
    }

    let uploadedByUser = null;
    if (userId) {
      uploadedByUser = await this.usersRepository.findOne({ where: { id: userId } });
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExtension = file.originalname ? file.originalname.split('.').pop() : 'bin';
    const generatedFileName = `file-${uniqueSuffix}.${fileExtension}`;
    
    let filePath = file.path || `./uploads/${generatedFileName}`;
    
    const uploadsDir = './uploads';
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    if (caseNumber) {
      const caseFolder = this.EnsureCaseFolderExists(caseNumber);
      const fileName = file.originalname || generatedFileName;
      const newFilePath = path.join(caseFolder, fileName);
      
      if (fs.existsSync(filePath)) {
        fs.renameSync(filePath, newFilePath);
        filePath = newFilePath;
      } else {
        if (file.buffer) {
          fs.writeFileSync(newFilePath, new Uint8Array(file.buffer));
        } else if (fs.existsSync(filePath)) {
          fs.copyFileSync(filePath, newFilePath);
        } else {
          throw new HttpException('No se pudo procesar el archivo', HttpStatus.INTERNAL_SERVER_ERROR);
        }
        filePath = newFilePath;
      }
    } else {
      if (!filePath.startsWith('./uploads/')) {
        const fileName = path.basename(filePath);
        const newFilePath = path.join(uploadsDir, fileName);
        if (fs.existsSync(filePath)) {
          fs.renameSync(filePath, newFilePath);
          filePath = newFilePath;
        }
      }
    }

    const fileData: Partial<File> = {
      name: file.originalname || 'archivo_sin_nombre',
      originalFileName: originalFileName,
      version: version,
      mime: file.mimetype,
      url: filePath.replace(/^\./g, ''),
      weightBytes: file.size,
      uploadedBy: uploadedByUser || undefined,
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
        fileSize: 1024 * 1024 * 5, 
      },
    };
  }
}