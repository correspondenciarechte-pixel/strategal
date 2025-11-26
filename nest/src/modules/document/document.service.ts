import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, IsNull } from 'typeorm';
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
   * @param caseFileId - Identificador del expediente para organizar archivos 
   * @returns Promise<Document> - Documento creado
   */
  async CreateWithType(
    data: Partial<Document> & { documentTypeName?: string },
    file?: Express.Multer.File,
    caseFileId?: number,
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
      

      const isTrackingDocument = documentType.name === 'Seguimiento';
      
      if (!isTrackingDocument) {
        const newTaskId = data.task?.id || null;
        
        const whereCondition: any = {
          documentType: { id: documentType.id },
          caseFile: { id: data.caseFile.id },
          file: {
            name: fileName
          },
          version: 1
        };
        
        if (newTaskId !== null) {
          whereCondition.task = { id: newTaskId };
        } else {
          whereCondition.task = IsNull();
        }
        
        documentFather = await this.documentsRepository.findOne({
          where: whereCondition,
          relations: ['file', 'task'],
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
    
    if (file) {
      const resolvedCaseFileId = caseFileId ?? savedDocument.caseFile?.id ?? null;
      
      if (resolvedCaseFileId) {
        const uploadResult = await this.filesService.UploadFile(file, resolvedCaseFileId, userId);
        
        if (uploadResult.file) {
          uploadResult.file.document = savedDocument;
          const savedFile = await this.filesService.create(uploadResult.file);
          savedDocument.file = savedFile;
          await this.documentsRepository.save(savedDocument);
        }
      }
    }
    
    return savedDocument;
  }


  async GetFileVersions(caseFileId: number, fileName: string): Promise<Document[]> {
    const fatherDocument = await this.documentsRepository.findOne({
      where: {
        caseFile: { id: caseFileId },
        file: { name: fileName },
        version: 1
      },
      relations: ['file', 'uploadedBy', 'documentType', 'task'],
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
      relations: ['file', 'uploadedBy', 'documentType', 'task'],
      order: { createdAt: 'DESC' }
    });

    const fatherDocumentTypeId = fatherDocument.documentType?.id || null;
    const fatherTaskId = fatherDocument.task?.id || null;

    const validVersions = allVersions.filter(version => {
      const versionDocumentTypeId = version.documentType?.id || null;
      const versionTaskId = version.task?.id || null;
      const versionFileName = version.file?.name || '';

      if (versionDocumentTypeId !== fatherDocumentTypeId) {
        return false;
      }

      if (versionTaskId !== fatherTaskId) {
        return false;
      }

      if (versionFileName !== fileName) {
        return false;
      }

      return true;
    });

    return validVersions;
  }


  async GetFileVersionsByDocumentId(caseFileId: number, documentId: number): Promise<Document[]> {
    const baseDoc = await this.documentsRepository.findOne({
      where: { id: documentId, caseFile: { id: caseFileId } },
      relations: ['documentFather', 'file', 'documentType', 'task']
    });
    
    if (!baseDoc) return [];
    
    const fatherId = baseDoc.documentFather?.id || baseDoc.id;
    
    const fatherDocument = await this.documentsRepository.findOne({
      where: { id: fatherId },
      relations: ['file', 'documentType', 'task']
    });
    
    if (!fatherDocument) return [];
    
    const allVersions = await this.documentsRepository.find({
      where: [
        { id: fatherId, caseFile: { id: caseFileId } },
        { documentFather: { id: fatherId }, caseFile: { id: caseFileId } }
      ],
      relations: ['file', 'uploadedBy', 'documentType', 'task'],
      order: { createdAt: 'DESC' }
    });


    const fatherDocumentTypeId = fatherDocument.documentType?.id || null;
    const fatherTaskId = fatherDocument.task?.id || null;
    const fatherFileName = fatherDocument.file?.name || '';

    const validVersions = allVersions.filter(version => {
      const versionDocumentTypeId = version.documentType?.id || null;
      const versionTaskId = version.task?.id || null;
      const versionFileName = version.file?.name || '';

      // Validar mismo tipo de documento
      if (versionDocumentTypeId !== fatherDocumentTypeId) {
        return false;
      }

      // Validar mismo slot (mismo taskId o ambos null)
      if (versionTaskId !== fatherTaskId) {
        return false;
      }

      // Validar mismo nombre de archivo
      if (versionFileName !== fatherFileName) {
        return false;
      }

      return true;
    });

    return validVersions;
  }

  async update(id: number, data: Partial<Document>): Promise<Document> {
    await this.documentsRepository.update(id, data);
    return this.documentsRepository.findOne({ 
      where: { id },
      relations: ['file', 'documentType', 'caseFile', 'task', 'uploadedBy']
    });
  }

}