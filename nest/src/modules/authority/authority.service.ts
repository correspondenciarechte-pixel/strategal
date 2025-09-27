import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Authority } from './authority.entity';

@Injectable()
export class AuthoritiesService {
  constructor(
    @InjectRepository(Authority)
    private authoritiesRepository: Repository<Authority>,
  ) {}

  async Create(data: Partial<Authority>): Promise<Authority> {
    const newAuthority = this.authoritiesRepository.create(data);
    return this.authoritiesRepository.save(newAuthority);
  }

  async GetAll(): Promise<Authority[]> {
    return this.authoritiesRepository.find({ relations: ['subject', 'caseFiles'] });
  }

  async GetBySubjectIds(subjectId: number): Promise<Authority[]> {
    return this.authoritiesRepository
      .createQueryBuilder('authority')
      .leftJoinAndSelect('authority.subject', 'subject')
      .leftJoinAndSelect('authority.caseFiles', 'caseFiles')
      .where('authority.subjectId = :subjectId', { subjectId })
      .getMany();
  }

  async FindByName(name: string): Promise<Authority> {
    return this.authoritiesRepository.findOne({ where: { name } });
  }
}