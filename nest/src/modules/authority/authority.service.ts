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

  async create(data: Partial<Authority>): Promise<Authority> {
    const newAuthority = this.authoritiesRepository.create(data);
    return this.authoritiesRepository.save(newAuthority);
  }

  async findAll(): Promise<Authority[]> {
    return this.authoritiesRepository.find({ relations: ['authorityCompliances'] });
  }

  async findOne(id: number): Promise<Authority> {
    const authority = await this.authoritiesRepository.findOne({ where: { id }, relations: ['authorityCompliances'] });
    if (!authority) {
      throw new NotFoundException(`Authority with ID ${id} not found`);
    }
    return authority;
  }

  async update(id: number, data: Partial<Authority>): Promise<Authority> {
    const authority = await this.findOne(id);
    this.authoritiesRepository.merge(authority, data);
    return this.authoritiesRepository.save(authority);
  }

  async remove(id: number): Promise<void> {
    const result = await this.authoritiesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Authority with ID ${id} not found`);
    }
  }
}