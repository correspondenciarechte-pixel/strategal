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


    async findOrCreate(roleData: { name: string; description?: string; accessLevel?: number }): Promise<Role> {
        let role = await this.roleRepository.findOne({ where: { name: roleData.name } });

        if (!role) {
            role = this.roleRepository.create(roleData);
            await this.roleRepository.save(role);
            // console.log(`[RolesService] Rol creado: ${role.name}`); // descomentar para depuración
        } else {
            // Opcional, actualiza el rol existente si las propiedades son diferentes
            let changed = false;
            if (roleData.description && role.description !== roleData.description) {
                role.description = roleData.description;
                changed = true;
            }
            if (roleData.accessLevel !== undefined && role.accessLevel !== roleData.accessLevel) {
                role.accessLevel = roleData.accessLevel;
                changed = true;
            }
          

            if (changed) {
                await this.roleRepository.save(role);
            } else {
            }
        }
        return role;
    }

    async findAll(): Promise<Role[]> {
        // Incluye las relaciones que necesites cargar por defecto
        return this.roleRepository.find({ relations: ['users', 'rolesMappings'] });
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