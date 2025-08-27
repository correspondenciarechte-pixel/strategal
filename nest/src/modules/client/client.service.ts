import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './client.entity';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private clientsRepository: Repository<Client>,
  ) {}

  async create(data: Partial<Client>): Promise<Client> {
    const newClient = this.clientsRepository.create(data);
    return this.clientsRepository.save(newClient);
  }

  async findAll(): Promise<Client[]> {
    return this.clientsRepository.find({ relations: ['caseFiles', 'proposals', 'impiCaseFiles', 'corporateControls'] });
  }

  async findOne(id: number): Promise<Client> {
    const client = await this.clientsRepository.findOne({ where: { id }, relations: ['caseFiles', 'proposals', 'impiCaseFiles', 'corporateControls'] });
    if (!client) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }
    return client;
  }

  async update(id: number, data: Partial<Client>): Promise<Client> {
    const client = await this.findOne(id);
    this.clientsRepository.merge(client, data);
    return this.clientsRepository.save(client);
  }

  async remove(id: number): Promise<void> {
    const result = await this.clientsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }
  }
}