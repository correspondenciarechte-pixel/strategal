import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Client } from './client.entity';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { PaginateClientsDto } from './dto/paginate-clients.dto';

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

  async Update(id: number, data: UpdateClientDto): Promise<Client> {
    const client = await this.FindOne(id);
    Object.assign(client, data);
    return this.clientRepository.save(client);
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

  async GetClientsPaginated(
    filters: PaginateClientsDto,
  ): Promise<{
    success: boolean;
    message: string;
    data: any[];
    meta: {
      totalItems: number;
      totalPages: number;
      currentPage: number;
      itemsPerPage: number;
    };
    timestamp: string;
  }> {
    const {
      search,
      caseNumber,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filters;

    const query = this.clientRepository
      .createQueryBuilder('client')
      .loadRelationCountAndMap('client.caseFilesCount', 'client.caseFiles');

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      query.andWhere(
        '(LOWER(client.name) LIKE :searchTerm OR LOWER(client.email) LIKE :searchTerm)',
        { searchTerm },
      );
    }

    if (caseNumber && caseNumber.trim()) {
      const caseNumberTerm = `%${caseNumber.trim().toLowerCase()}%`;
      query
        .leftJoin('client.caseFiles', 'caseFile')
        .andWhere('LOWER(caseFile.caseNumber) LIKE :caseNumberTerm', {
          caseNumberTerm,
        });
    }

    const allowedSortFields = ['createdAt', 'name', 'email', 'phoneNumber'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const order: 'ASC' | 'DESC' = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    query.orderBy(`client.${sortField}`, order);

    const currentPage = page && page > 0 ? page : 1;
    const itemsPerPage = limit && limit > 0 ? limit : 10;
    const offset = (currentPage - 1) * itemsPerPage;

    query.skip(offset).take(itemsPerPage);

    const [clients, totalItems] = await query.getManyAndCount();
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

    const mappedClients = clients.map((client: any) => ({
      id: client.id,
      name: client.name,
      email: client.email,
      phoneNumber: client.phoneNumber,
      observations: client.observations || null,
      createdAt: client.createdAt,
      caseFilesCount:
        typeof (client as any).caseFilesCount === 'number'
          ? (client as any).caseFilesCount
          : 0,
    }));

    return {
      success: true,
      message: 'Clients retrieved successfully',
      data: mappedClients,
      meta: {
        totalItems,
        totalPages,
        currentPage,
        itemsPerPage,
      },
      timestamp: new Date().toISOString(),
    };
  }
}