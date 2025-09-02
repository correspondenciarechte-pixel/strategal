import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './role.entity';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
  ) {}

  async create(data: Partial<Role>): Promise<Role> {
    const newRole = this.roleRepository.create(data);
    return this.roleRepository.save(newRole);
  }

  async findAll(): Promise<Role[]> {
    return this.roleRepository.find({ relations: ['lawyers'] });
  }

  async FindRole(id: number): Promise<Role> {
    const role = await this.roleRepository.findOne({ where: { id }, relations: ['lawyers'] });
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
    return role;
  }

  async update(id: number, data: Partial<Role>): Promise<Role> {
    const role = await this.FindRole(id);
    this.roleRepository.merge(role, data);
    return this.roleRepository.save(role);
  }

  async remove(id: number): Promise<void> {
    const result = await this.roleRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
  }
}