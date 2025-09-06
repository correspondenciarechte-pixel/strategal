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


    async findOrCreate(roleData: { name: string; description?: string; accessLevel?: number }): Promise<Role> {
        let role = await this.rolesRepository.findOne({ where: { name: roleData.name } });

        if (!role) {
            role = this.rolesRepository.create(roleData);
            await this.rolesRepository.save(role);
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
                await this.rolesRepository.save(role);
            } else {
            }
        }
        return role;
    }

    async findAll(): Promise<Role[]> {
        // Incluye las relaciones que necesites cargar por defecto
        return this.rolesRepository.find({ relations: ['users', 'rolesMappings'] });
    }

    async findOne(id: number): Promise<Role> {
        const role = await this.rolesRepository.findOne({ where: { id }, relations: ['users', 'rolesMappings'] });
        if (!role) {
            throw new NotFoundException(`Role with ID ${id} not found`);
        }
        return role;
    }

    async findOneByName(name: string): Promise<Role | null> {
        return await this.rolesRepository.findOne({ where: { name } });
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