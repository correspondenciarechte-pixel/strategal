import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoleMapping } from './role-mapping.entity';
import { RoleService } from '../role/role.service';
import { User } from '../users/users.entity';

@Injectable()
export class RoleMappingService {

    constructor(  
        @InjectRepository(RoleMapping)
        private readonly roleMappingRepository: Repository<RoleMapping>,
        private readonly roleService: RoleService
    ) {}

    // ✅ Jarabesoft Standard: Simple role mapping
    async NewRoleMapping(user: User, roleName: string): Promise<RoleMapping> {
        try {
            const roleInfo = await this.roleService.FindRole(user.id);
            
            if (!roleInfo) {
                throw new BadRequestException(`Role '${roleName}' not found`);
            }

            // ✅ Check if user already has a role mapping
            const existingMapping = await this.roleMappingRepository.findOne({
                where: { user: { id: user.id } }
            });

            if (existingMapping) {
                // Update existing mapping
                existingMapping.principalType = roleInfo.name;
                existingMapping.role = roleInfo;
                
                return await this.roleMappingRepository.save(existingMapping);
            } else {
                // Create new mapping
                const newRoleMapping = this.roleMappingRepository.create({
                    principalType: roleInfo.name, // ✅ Store actual role name
                    role: roleInfo,
                    user: user
                });

                return await this.roleMappingRepository.save(newRoleMapping);
            }

        } catch (error) {
            throw new BadRequestException(`Error creating role mapping: ${error.message}`);
        }
    }

    // ✅ Get user's current role mapping
    async GetUserRoleMapping(userId: number): Promise<RoleMapping | null> {
        return await this.roleMappingRepository.findOne({
            where: { user: { id: userId } },
            relations: ['role', 'user']
        });
    }

    // ✅ Remove user role mapping
    async RevokeUserRole(userId: number): Promise<boolean> {
        const mapping = await this.roleMappingRepository.findOne({
            where: { user: { id: userId } }
        });

        if (!mapping) return false;

        await this.roleMappingRepository.remove(mapping);
        return true;
    }
}