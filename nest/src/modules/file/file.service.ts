import { Injectable, NotFoundException, HttpException, HttpStatus, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { diskStorage } from 'multer';
import { File } from './file.entity';
import { User } from '../users/users.entity';
import * as fs from 'fs';
import * as fsPromises from 'fs/promises';
import * as path from 'path';
import { Document } from '../document/document.entity';

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(File)
    private filesRepository: Repository<File>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private readonly dataSource: DataSource,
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

    let uploadedByUser = null;
    if (userId) {
      uploadedByUser = await this.usersRepository.findOne({ where: { id: userId } });
    }

    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const fileExtension =
      file.originalname && file.originalname.includes('.')
        ? file.originalname.split('.').pop()
        : '';
    const generatedFileName = fileExtension
      ? `file-${uniqueSuffix}.${fileExtension}`
      : `file-${uniqueSuffix}`;
    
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
      mime: file.mimetype,
      url: filePath.replace(/^\./g, ''),
      weightBytes: file.size,
    };

    const newFile = await this.create(fileData);

    return {
      message: 'Archivo subido con éxito',
      file: newFile,
    };
  }

  async CopyFile(sourceFileId: number, targetCaseFileId: number): Promise<File> {
    const sourceFile = await this.filesRepository.findOne({
      where: { id: sourceFileId },
      relations: ['document', 'document.caseFile']
    });

    if (!sourceFile) {
      throw new NotFoundException(`Archivo con ID ${sourceFileId} no encontrado`);
    }

    const targetCaseFile = await this.filesRepository.manager.findOne('CaseFiles', {
      where: { id: targetCaseFileId }
    });

    if (!targetCaseFile) {
      throw new NotFoundException(`Expediente con ID ${targetCaseFileId} no encontrado`);
    }

    const sourcePath = path.join('.', sourceFile.url);
    if (!fs.existsSync(sourcePath)) {
      throw new NotFoundException(`Archivo físico no encontrado: ${sourcePath}`);
    }

    const targetCaseNumber = (targetCaseFile as any).caseNumber;
    const targetFolder = this.EnsureCaseFolderExists(targetCaseNumber);
    const fileName = path.basename(sourceFile.url);
    const targetPath = path.join(targetFolder, fileName);

    fs.copyFileSync(sourcePath, targetPath);

    const copiedFile = this.filesRepository.create({
      name: sourceFile.name,
      originalFileName: sourceFile.originalFileName,
      mime: sourceFile.mime,
      url: targetPath.replace(/^\./g, ''),
      weightBytes: sourceFile.weightBytes,
      tags: sourceFile.tags
    });

    return await this.filesRepository.save(copiedFile);
  }

  static GetMulterConfigStatic() {
    return {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadsDir = './uploads';
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          cb(null, uploadsDir);
        },
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          const sanitizedFieldName = (file.fieldname || 'file').replace(/\s+/g, '_');
          const originalExtension = file.originalname && file.originalname.includes('.')
            ? file.originalname.split('.').pop()
            : '';
          const extensionSuffix = originalExtension ? `.${originalExtension}` : '';
          cb(null, `${sanitizedFieldName}-${uniqueSuffix}${extensionSuffix}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        cb(null, true);
      },
      limits: {
        fileSize: 1024 * 1024 * 200,
      },
    };
  }

  async HardDeleteFile(id: number): Promise<void> {

    let physicalFilePath: string;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

      try {
      const fileToDelete = await queryRunner.manager.findOne(File, { where: { id } });
      if (!fileToDelete) {
        throw new NotFoundException(`Archivo con ID ${id} no encontrado.`);
      }
      physicalFilePath = path.join('.', fileToDelete.url); 

      const documentToDelete = await queryRunner.manager.findOne(Document, { 
        where: { file: { id } } 
      });

      if (documentToDelete) {
        await queryRunner.manager.update(
          Document,
          { documentFather: { id: documentToDelete.id } },
          { documentFather: null }
        );
        await queryRunner.manager.remove(fileToDelete);
        await queryRunner.manager.remove(documentToDelete);

      } else {
        await queryRunner.manager.remove(fileToDelete);
      }
      
      await queryRunner.commitTransaction();
      
      await fsPromises.unlink(physicalFilePath).catch((fileError) => {
        console.warn(`Error al eliminar archivo físico ${physicalFilePath}:`, fileError.message);
      });

    } catch (error) {
      await queryRunner.rollbackTransaction();
      
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Error al intentar eliminar el archivo.');
    } finally {
      await queryRunner.release();
    }
  }
  
}