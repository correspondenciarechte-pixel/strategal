import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Communication } from './communication.entity';

@Injectable()
export class CommunicationsService {
  constructor(
    @InjectRepository(Communication)
    private communicationsRepository: Repository<Communication>,
  ) {}

  async create(data: Partial<Communication>): Promise<Communication> {
    const newCommunication = this.communicationsRepository.create(data);
    return this.communicationsRepository.save(newCommunication);
  }

  async findAll(): Promise<Communication[]> {
    return this.communicationsRepository.find({ relations: ['lawyer', 'caseFile'] });
  }

  async findOne(id: number): Promise<Communication> {
    const communication = await this.communicationsRepository.findOne({ where: { id }, relations: ['lawyer', 'caseFile'] });
    if (!communication) {
      throw new NotFoundException(`Communication with ID ${id} not found`);
    }
    return communication;
  }

  async update(id: number, data: Partial<Communication>): Promise<Communication> {
    const communication = await this.findOne(id);
    this.communicationsRepository.merge(communication, data);
    return this.communicationsRepository.save(communication);
  }

  async remove(id: number): Promise<void> {
    const result = await this.communicationsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Communication with ID ${id} not found`);
    }
  }
}