import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from './document.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { FilesService } from '../file/file.service';
import { User } from '../users/users.entity';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(DocumentType)
    private documentTypeRepository: Repository<DocumentType>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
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
    let documentFather: Document | null = null;
    let version = 1;
    let uploadedByUser: any = null;
    
    if (userId) uploadedByUser = await this.userRepository.findOne({ where: { id: userId } });
    
    if (data.documentTypeName) {
      documentType = await this.documentTypeRepository.findOne({
        where: { name: data.documentTypeName }
      });
    }

    if (file && data.caseFile && documentType) {
      const fileName = file.originalname || 'archivo_sin_nombre';
      
      documentFather = await this.documentsRepository.findOne({
        where: {
          documentType: { id: documentType.id },
          caseFile: { id: data.caseFile.id },
          file: {
            name: fileName
          }
        },
        relations: ['file'],
        order: { createdAt: 'ASC' }
      });

      if (documentFather) {
        const versionsCount = await this.documentsRepository.count({
          where: {
            documentFather: { id: documentFather.id }
          }
        });
        version = versionsCount + 2; 
      }
    }

    const { documentTypeName, ...documentData } = data;
    
    const newDocument = this.documentsRepository.create({
      ...documentData,
      documentType: documentType,
      documentFather: documentFather,
      version: version,
      uploadedBy: uploadedByUser
    });

    const savedDocument = await this.documentsRepository.save(newDocument);
    
    if (file && caseNumber) {
      const caseFileId = savedDocument.caseFile?.id || null;
      const uploadResult = await this.filesService.UploadFile(file, caseNumber, caseFileId, userId);
      
      if (uploadResult.file) {
        uploadResult.file.document = savedDocument;
        const savedFile = await this.filesService.create(uploadResult.file);
        savedDocument.file = savedFile;
        await this.documentsRepository.save(savedDocument);
      }
    }
    
    return savedDocument;
  }

  /**
   * Obtiene todas las versiones de un archivo específico por su nombre
   * @param caseFileId ID del expediente
   * @param fileName Nombre del archivo
   * @returns Promise<Document[]> Array de documentos con el archivo (versiones)
   */
  async GetFileVersions(caseFileId: number, fileName: string): Promise<Document[]> {
    const fatherDocument = await this.documentsRepository.findOne({
      where: {
        caseFile: { id: caseFileId },
        file: { name: fileName },
        version: 1
      },
      relations: ['file', 'uploadedBy'],
      order: { createdAt: 'ASC' }
    });

    if (!fatherDocument) {
      return [];
    }

    const allVersions = await this.documentsRepository.find({
      where: [
        { id: fatherDocument.id },
        { documentFather: { id: fatherDocument.id } }
      ],
      relations: ['file', 'uploadedBy'],
      order: { createdAt: 'DESC' }
    });

    return allVersions;
  }

  async GetFileVersionsByDocumentId(caseFileId: number, documentId: number): Promise<Document[]> {
    const baseDoc = await this.documentsRepository.findOne({
      where: { id: documentId, caseFile: { id: caseFileId } },
      relations: ['documentFather']
    });
    if (!baseDoc) return [];
    const fatherId = baseDoc.documentFather?.id || baseDoc.id;
    const allVersions = await this.documentsRepository.find({
      where: [
        { id: fatherId, caseFile: { id: caseFileId } },
        { documentFather: { id: fatherId }, caseFile: { id: caseFileId } }
      ],
      relations: ['file', 'uploadedBy'],
      order: { createdAt: 'DESC' }
    });
    return allVersions;
  }

  async CopyDocument(sourceDocumentId: number, targetCaseFileId: number): Promise<Document> {
    const sourceDocument = await this.documentsRepository.findOne({
      where: { id: sourceDocumentId },
      relations: ['file', 'documentType', 'uploadedBy', 'caseFile']
    });

    if (!sourceDocument) {
      throw new NotFoundException(`Documento con ID ${sourceDocumentId} no encontrado`);
    }

    if (!sourceDocument.file) {
      throw new NotFoundException(`El documento con ID ${sourceDocumentId} no tiene archivo asociado`);
    }

    const copiedFile = await this.filesService.CopyFile(sourceDocument.file.id, targetCaseFileId);

    const copiedDocument = this.documentsRepository.create({
      observations: sourceDocument.observations,
      documentType: sourceDocument.documentType,
      file: copiedFile,
      uploadedBy: sourceDocument.uploadedBy,
      caseFile: { id: targetCaseFileId } as any,
      version: 1,
      documentFather: null
    });

    const savedDocument = await this.documentsRepository.save(copiedDocument);
    return savedDocument;
  }
}