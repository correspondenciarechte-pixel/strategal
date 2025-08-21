import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './role.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
  ) {}

  async create(data: Partial<Role>): Promise<Role> {
    const newRole = this.rolesRepository.create(data);
    return this.rolesRepository.save(newRole);
  }

  async findAll(): Promise<Role[]> {
    return this.rolesRepository.find({ relations: ['lawyers'] });
  }

  async findOne(id: number): Promise<Role> {
    const role = await this.rolesRepository.findOne({ where: { id }, relations: ['lawyers'] });
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
    return role;
  }

  async update(id: number, data: Partial<Role>): Promise<Role> {
    const role = await this.findOne(id);
    this.rolesRepository.merge(role, data);
    return this.rolesRepository.save(role);
  }

  async remove(id: number): Promise<void> {
    const result = await this.rolesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
  }
}