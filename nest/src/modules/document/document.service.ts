import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from './document.entity';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
  ) {}

  async create(data: Partial<Document>): Promise<Document> {
    const newDocument = this.documentsRepository.create(data);
    return this.documentsRepository.save(newDocument);
  }

  async findAll(): Promise<Document[]> {
    return this.documentsRepository.find({
      relations: ['caseFile', 'promotion', 'appeal', 'suspension', 'stage', 'files'],
    });
  }

  async findOne(id: number): Promise<Document> {
    const document = await this.documentsRepository.findOne({
      where: { id },
      relations: ['caseFile', 'promotion', 'appeal', 'suspension', 'stage', 'files'],
    });
    if (!document) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }
    return document;
  }

  async update(id: number, data: Partial<Document>): Promise<Document> {
    const document = await this.findOne(id);
    this.documentsRepository.merge(document, data);
    return this.documentsRepository.save(document);
  }

  async remove(id: number): Promise<void> {
    const result = await this.documentsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Document with ID ${id} not found`);
    }
  }
}