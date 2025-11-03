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