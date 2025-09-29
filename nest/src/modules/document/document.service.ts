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
    caseNumber?: string
  ): Promise<Document> {
    let documentType: DocumentType | null = null;
    
    if (data.documentTypeName) {
      documentType = await this.documentTypeRepository.findOne({
        where: { name: data.documentTypeName }
      });
    }

    const { documentTypeName, ...documentData } = data;
    
    let uploadedFile = null;
    if (file && caseNumber) {
      const uploadResult = await this.filesService.UploadFile(file, caseNumber);
      documentData.folderLink = uploadResult.file.url;
      documentData.observations = documentData.observations || `Archivo subido automáticamente: ${file.originalname}`;
      uploadedFile = uploadResult.file;
    }
    
    const newDocument = this.documentsRepository.create({
      ...documentData,
      documentType: documentType
    });
    
    const savedDocument = await this.documentsRepository.save(newDocument);
    
    if (uploadedFile) {
      uploadedFile.document = savedDocument;
      await this.filesService.create(uploadedFile);
    }
    
    return savedDocument;
  }
}