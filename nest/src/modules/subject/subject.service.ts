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

  async findAll(): Promise<Subject[]> {
    return this.subjectRepository.find();
  }

  async findOne(id: number): Promise<Subject> {
    return this.subjectRepository.findOne({ where: { id } });
  }

  async findByName(name: string): Promise<Subject> {
    return this.subjectRepository.findOne({ where: { name } });
  }

  async create(name: string): Promise<Subject> {
    const subject = this.subjectRepository.create({ name });
    return this.subjectRepository.save(subject);
  }

  async update(id: number, name: string): Promise<Subject> {
    await this.subjectRepository.update(id, { name });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.subjectRepository.delete(id);
  }
}
