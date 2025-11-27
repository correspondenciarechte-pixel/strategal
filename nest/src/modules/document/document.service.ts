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
      const originalFileName = file.originalname || 'archivo_sin_nombre';

      const isTrackingDocument = documentType.name === 'Seguimiento';

      if (!isTrackingDocument) {
        const newTaskId = data.task?.id || null;
        const uploadBatchId = (data as any).uploadBatchId ?? null;

        const allowedTypeIds: number[] = [documentType.id];

        const whereBaseCondition: any = {
          documentType: { id: In(allowedTypeIds) },
          caseFile: { id: data.caseFile.id },
          version: 1,
        };

        if (newTaskId !== null) {
          whereBaseCondition.task = { id: newTaskId };
        } else {
          whereBaseCondition.task = IsNull();
        }

        if (uploadBatchId !== null) {
          whereBaseCondition.uploadBatchId = uploadBatchId;
        } else {
          whereBaseCondition.uploadBatchId = IsNull();
        }

        documentFather = await this.documentsRepository.findOne({
          where: {
            ...whereBaseCondition,
            file: {
              originalFileName: originalFileName,
            },
          },
          relations: ['file', 'task', 'documentType'],
          order: { createdAt: 'ASC' },
        });

        if (!documentFather) {
          documentFather = await this.documentsRepository.findOne({
            where: {
              ...whereBaseCondition,
              file: {
                name: originalFileName,
              },
            },
            relations: ['file', 'task', 'documentType'],
            order: { createdAt: 'ASC' },
          });
        }


        if (documentFather) {
          const versionsCount = await this.documentsRepository.count({
            where: {
              documentFather: { id: documentFather.id },
            },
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
    
    // Recargar el documento con todas sus relaciones para asegurar que documentType esté disponible
    const documentWithRelations = await this.documentsRepository.findOne({
      where: { id: savedDocument.id },
      relations: ['file', 'documentType', 'uploadedBy', 'task', 'caseFile']
    });
    
    return documentWithRelations || savedDocument;
  }


  async GetFileVersions(caseFileId: number, fileName: string): Promise<Document[]> {
    const fatherDocument = await this.documentsRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.file', 'file')
      .leftJoinAndSelect('document.uploadedBy', 'uploadedBy')
      .leftJoinAndSelect('document.documentType', 'documentType')
      .leftJoinAndSelect('document.task', 'task')
      .where('document.caseFileId = :caseFileId', { caseFileId })
      .andWhere('document.version = :version', { version: 1 })
      .andWhere('(file.originalFileName = :fileName OR file.name = :fileName)', { fileName })
      .orderBy('document.createdAt', 'ASC')
      .getOne();

    if (!fatherDocument) {
      return [];
    }

    const fatherId = fatherDocument.id;
    const allVersions = await this.documentsRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.file', 'file')
      .leftJoinAndSelect('document.uploadedBy', 'uploadedBy')
      .leftJoinAndSelect('document.documentType', 'documentType')
      .leftJoinAndSelect('document.task', 'task')
      .where('(document.id = :fatherId OR document.documentFatherId = :fatherId)', { fatherId })
      .orderBy('document.createdAt', 'DESC')
      .getMany();

    const fatherDocumentTypeId = fatherDocument.documentType?.id || null;
    const fatherTaskId = fatherDocument.task?.id || null;
    const fatherFileName =
      fatherDocument.file?.originalFileName || fatherDocument.file?.name || '';

    const validVersions = allVersions.filter((version) => {
      const versionDocumentTypeId = version.documentType?.id || null;
      const versionTaskId = version.task?.id || null;
      const versionFileName =
        version.file?.originalFileName || version.file?.name || '';

      if (versionDocumentTypeId !== fatherDocumentTypeId) {
        return false;
      }

      if (versionTaskId !== fatherTaskId) {
        return false;
      }

      if (versionFileName !== fatherFileName) {
        return false;
      }

      return true;
    });

    return validVersions;
  }


  async GetFileVersionsByDocumentId(caseFileId: number, documentId: number): Promise<Document[]> {
    const baseDoc = await this.documentsRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.documentFather', 'documentFather')
      .leftJoinAndSelect('document.file', 'file')
      .leftJoinAndSelect('document.documentType', 'documentType')
      .leftJoinAndSelect('document.task', 'task')
      .where('document.id = :documentId', { documentId })
      .andWhere('document.caseFileId = :caseFileId', { caseFileId })
      .getOne();
    
    if (!baseDoc) return [];
    
    const fatherId = baseDoc.documentFather?.id || baseDoc.id;
    
    const fatherDocument = await this.documentsRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.file', 'file')
      .leftJoinAndSelect('document.documentType', 'documentType')
      .leftJoinAndSelect('document.task', 'task')
      .where('document.id = :fatherId', { fatherId })
      .getOne();
    
    if (!fatherDocument) return [];
    
    const allVersions = await this.documentsRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.file', 'file')
      .leftJoinAndSelect('document.uploadedBy', 'uploadedBy')
      .leftJoinAndSelect('document.documentType', 'documentType')
      .leftJoinAndSelect('document.task', 'task')
      .where('document.caseFileId = :caseFileId', { caseFileId })
      .andWhere('(document.id = :fatherId OR document.documentFatherId = :fatherId)', { fatherId })
      .orderBy('document.createdAt', 'DESC')
      .getMany();


    const fatherDocumentTypeId = fatherDocument.documentType?.id || null;
    const fatherTaskId = fatherDocument.task?.id || null;
    const fatherFileName =
      fatherDocument.file?.originalFileName || fatherDocument.file?.name || '';

    const validVersions = allVersions.filter((version) => {
      const versionDocumentTypeId = version.documentType?.id || null;
      const versionTaskId = version.task?.id || null;
      const versionFileName =
        version.file?.originalFileName || version.file?.name || '';

      // Validar mismo tipo de documento
      if (versionDocumentTypeId !== fatherDocumentTypeId) {
        return false;
      }

      // Validar mismo slot (mismo taskId o ambos null)
      if (versionTaskId !== fatherTaskId) {
        return false;
      }

      // Validar mismo nombre de archivo (normalizado)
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