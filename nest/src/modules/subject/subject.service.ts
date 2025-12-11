import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subject } from './subject.entity';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';

@Injectable()
export class SubjectService {
  private readonly logger = new Logger(SubjectService.name);

  constructor(
    @InjectRepository(Subject)
    private subjectRepository: Repository<Subject>,
    @InjectRepository(TrackingHeader)
    private readonly trackingHeaderRepository: Repository<TrackingHeader>,
  ) {}

  async GetAll(): Promise<Subject[]> {
    return this.subjectRepository.find();
  }


  async Create(name: string): Promise<Subject> {
    const subject = this.subjectRepository.create({ name });
    return this.subjectRepository.save(subject);
  }

  async FindByName(name: string): Promise<Subject> {
    return this.subjectRepository.findOne({ where: { name } });
  }

  async GetSubjectsWithConfiguredHeaders(): Promise<Subject[]> {
    const allSubjects = await this.subjectRepository.find({
      relations: ['authorities'],
      order: { name: 'ASC' }
    });

    const rawHeaders = await this.trackingHeaderRepository
      .createQueryBuilder('th')
      .select(['th.subjectId', 'th.authorityId'])
      .distinct(true)
      .getRawMany();
    
    const filteredSubjects = allSubjects.map(subject => {
      
      const validAuthorities = subject.authorities.filter(authority => {
        return rawHeaders.some(raw => {
          const rawSubId = raw.th_subjectId ?? raw.subjectId ?? raw.subject_id;
          const rawAuthId = raw.th_authorityId ?? raw.authorityId ?? raw.authority_id;

          return String(rawSubId) === String(subject.id) && 
                 String(rawAuthId) === String(authority.id);
        });
      });

      return { ...subject, authorities: validAuthorities };
    })
    .filter(subject => subject.authorities.length > 0);

    return filteredSubjects;
  }

  
}
