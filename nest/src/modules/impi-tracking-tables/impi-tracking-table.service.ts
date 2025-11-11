import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiTrackingTable } from './entities/impi-tracking-table.entity';

@Injectable()
export class ImpiTrackingTablesService {
  constructor(
    @InjectRepository(ImpiTrackingTable)
    private readonly impiTrackingTableRepository: Repository<ImpiTrackingTable>,
  ) {}

  async FindAllWithHeaders(): Promise<ImpiTrackingTable[]> {
    return this.impiTrackingTableRepository.find({
      relations: ['headers'],
      order: {
        tableName: 'ASC',
        headers: {
          displayOrder: 'ASC',
        },
      },
    });
  }
}

