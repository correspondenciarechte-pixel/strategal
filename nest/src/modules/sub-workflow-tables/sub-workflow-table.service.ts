import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubWorkflowTable } from './entities/sub-workflow-table.entity';

interface FindAllParams {
  authorityId?: number;
  subjectId?: number;
}

@Injectable()
export class SubWorkflowTablesService {
  constructor(
    @InjectRepository(SubWorkflowTable)
    private readonly subWorkflowTableRepository: Repository<SubWorkflowTable>,
  ) {}

  async FindAllWithHeaders(params?: FindAllParams): Promise<SubWorkflowTable[]> {
    const queryBuilder = this.subWorkflowTableRepository
      .createQueryBuilder('table')
      .leftJoinAndSelect('table.headers', 'headers')
      .leftJoinAndSelect('table.authority', 'authority')
      .leftJoinAndSelect('table.subject', 'subject');

    if (params?.subjectId && params?.authorityId) {
      queryBuilder.andWhere('table.subjectId = :subjectId', { subjectId: params.subjectId });
      queryBuilder.andWhere('(table.authorityId IS NULL OR table.authorityId = :authorityId)', { authorityId: params.authorityId });
    } else if (params?.subjectId) {
      queryBuilder.andWhere('table.subjectId = :subjectId', { subjectId: params.subjectId });
    } else if (params?.authorityId) {
      queryBuilder.andWhere('table.authorityId = :authorityId', { authorityId: params.authorityId });
    }

    queryBuilder.orderBy('table.tableName', 'ASC');
    queryBuilder.addOrderBy('headers.displayOrder', 'ASC');

    return queryBuilder.getMany();
  }
}

