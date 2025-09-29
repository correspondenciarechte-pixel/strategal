import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DocumentType } from './document-type.entity';

@Injectable()
export class DocumentTypeService {
  constructor(
    @InjectRepository(DocumentType)
    private documentTypeRepository: Repository<DocumentType>,
  ) {}

  async findAll(): Promise<DocumentType[]> {
    return this.documentTypeRepository.find({
      where: { isActive: true },
      order: { order: 'ASC' }
    });
  }

  async findOne(id: number): Promise<DocumentType> {
    return this.documentTypeRepository.findOne({ where: { id } });
  }

  async findByName(name: string): Promise<DocumentType> {
    return this.documentTypeRepository.findOne({ where: { name } });
  }

  async create(documentTypeData: Partial<DocumentType>): Promise<DocumentType> {
    const documentType = this.documentTypeRepository.create(documentTypeData);
    return this.documentTypeRepository.save(documentType);
  }

  async update(id: number, documentTypeData: Partial<DocumentType>): Promise<DocumentType> {
    await this.documentTypeRepository.update(id, documentTypeData);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.documentTypeRepository.delete(id);
  }

  async softDelete(id: number): Promise<void> {
    await this.documentTypeRepository.update(id, { isActive: false });
  }

  async reorderDocumentTypes(documentTypeIds: number[]): Promise<void> {
    for (let i = 0; i < documentTypeIds.length; i++) {
      await this.documentTypeRepository.update(documentTypeIds[i], { order: i + 1 });
    }
  }
}
