import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from './document.entity';
import { DocumentType } from '../document-type/document-type.entity';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(DocumentType)
    private documentTypeRepository: Repository<DocumentType>,
  ) {}

  async create(data: Partial<Document>): Promise<Document> {
    const newDocument = this.documentsRepository.create(data);
    return this.documentsRepository.save(newDocument);
  }

  async CreateWithType(data: Partial<Document> & { documentTypeName?: string }): Promise<Document> {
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
    
    return this.documentsRepository.save(newDocument);
  }

  async findByCaseFile(caseFileId: number): Promise<Document[]> {
    return this.documentsRepository.find({
      where: { caseFile: { id: caseFileId } },
      relations: ['documentType', 'files']
    });
  }
}