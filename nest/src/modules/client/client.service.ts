import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Client } from './client.entity';
import { CreateClientDto } from './dto/create-client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private clientRepository: Repository<Client>,
  ) {}

  async Create(data: CreateClientDto): Promise<Client> {
    const newClient = this.clientRepository.create(data);
    return this.clientRepository.save(newClient);
  }
  async FindOne(id: number): Promise<Client> {
    const client = await this.clientRepository.findOneBy({ id });
    if (!client) {
      throw new NotFoundException(`Cliente con ID ${id} no encontrado.`);
    }
    return client;
  }

  async FindAll(): Promise<Client[]> {
    return this.clientRepository.find({
      relations: ['caseFiles', 'proposals', 'impiCaseFiles', 'corporateControls'],
      order: { createdAt: 'DESC' },
    });
  }

  async FindByName(name: string): Promise<Client[]> {
    if (!name || name.trim().length < 2) {
      return [];
    }
    return this.clientRepository.find({
      where: {
        name: ILike(`%${name.trim()}%`),
      },
      take: 10,
    });
  }
}