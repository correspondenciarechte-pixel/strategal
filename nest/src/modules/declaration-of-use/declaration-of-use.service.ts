import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeclarationOfUse } from './declaration-of-use.entity';

@Injectable()
export class DeclarationOfUsesService {
  constructor(
    @InjectRepository(DeclarationOfUse)
    private declarationOfUsesRepository: Repository<DeclarationOfUse>,
  ) {}

  async create(data: Partial<DeclarationOfUse>): Promise<DeclarationOfUse> {
    const newDeclaration = this.declarationOfUsesRepository.create(data);
    return this.declarationOfUsesRepository.save(newDeclaration);
  }

  async findAll(): Promise<DeclarationOfUse[]> {
    return this.declarationOfUsesRepository.find({ relations: ['impiCaseFile'] });
  }

  async findOne(id: number): Promise<DeclarationOfUse> {
    const declaration = await this.declarationOfUsesRepository.findOne({ where: { id }, relations: ['impiCaseFile'] });
    if (!declaration) {
      throw new NotFoundException(`DeclarationOfUse with ID ${id} not found`);
    }
    return declaration;
  }

  async update(id: number, data: Partial<DeclarationOfUse>): Promise<DeclarationOfUse> {
    const declaration = await this.findOne(id);
    this.declarationOfUsesRepository.merge(declaration, data);
    return this.declarationOfUsesRepository.save(declaration);
  }

  async remove(id: number): Promise<void> {
    const result = await this.declarationOfUsesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`DeclarationOfUse with ID ${id} not found`);
    }
  }
}