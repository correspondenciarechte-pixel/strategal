import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from './document.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { FilesService } from '../file/file.service';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(DocumentType)
    private documentTypeRepository: Repository<DocumentType>,
    private filesService: FilesService,
  ) {}

  async create(data: Partial<Document>): Promise<Document> {
    const newDocument = this.documentsRepository.create(data);
    return this.documentsRepository.save(newDocument);
  }

  /**
   * Crear documento con tipo opcional y archivo opcional
   * @param data - Datos del documento
   * @param file - Archivo opcional a subir
   * @param caseNumber - Número del caso para organizar archivos 
   * @returns Promise<Document> - Documento creado
   */
  async CreateWithType(
    data: Partial<Document> & { documentTypeName?: string },
    file?: Express.Multer.File,
    caseNumber?: string,
    userId?: number
  ): Promise<Document> {
    let documentType: DocumentType | null = null;
    
    if (data.documentTypeName) {
      documentType = await this.documentTypeRepository.findOne({
        where: { name: data.documentTypeName }
      });
    }

    const { documentTypeName, ...documentData } = data;
    
    const newDocument = this.documentsRepository.create({
      ...documentData,
      documentType: documentType
    });

    const savedDocument = await this.documentsRepository.save(newDocument);
    
    if (file && caseNumber) {
      const caseFileId = savedDocument.caseFile?.id || null;
      const uploadResult = await this.filesService.UploadFile(file, caseNumber, caseFileId, userId);
      
      if (uploadResult.file) {
        uploadResult.file.document = savedDocument;
        await this.filesService.create(uploadResult.file);
        
        if (!savedDocument.folderLink) {
          savedDocument.folderLink = uploadResult.file.url;
        }
        if (!savedDocument.observations) {
          savedDocument.observations = `Archivo subido automáticamente: ${file.originalname}`;
        }
        await this.documentsRepository.save(savedDocument);
      }
    }
    
    return savedDocument;
  }
}