import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PntRequest } from './pnt-request.entity';

@Injectable()
export class PntRequestsService {
  constructor(
    @InjectRepository(PntRequest)
    private pntRequestsRepository: Repository<PntRequest>,
  ) {}

  async create(data: Partial<PntRequest>): Promise<PntRequest> {
    const newRequest = this.pntRequestsRepository.create(data);
    return this.pntRequestsRepository.save(newRequest);
  }

  async findAll(): Promise<PntRequest[]> {
    return this.pntRequestsRepository.find({ relations: ['compliance'] });
  }

  async findOne(id: number): Promise<PntRequest> {
    const request = await this.pntRequestsRepository.findOne({ where: { id }, relations: ['compliance'] });
    if (!request) {
      throw new NotFoundException(`PntRequest with ID ${id} not found`);
    }
    return request;
  }

  async update(id: number, data: Partial<PntRequest>): Promise<PntRequest> {
    const request = await this.findOne(id);
    this.pntRequestsRepository.merge(request, data);
    return this.pntRequestsRepository.save(request);
  }

  async remove(id: number): Promise<void> {
    const result = await this.pntRequestsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`PntRequest with ID ${id} not found`);
    }
  }
}