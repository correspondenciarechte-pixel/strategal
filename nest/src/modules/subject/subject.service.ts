import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subject } from './subject.entity';

@Injectable()
export class SubjectService {
  constructor(
    @InjectRepository(Subject)
    private subjectRepository: Repository<Subject>,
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

  
}
